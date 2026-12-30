from fastapi import APIRouter, Depends, Query, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, or_, select, union
from typing import List, Optional
from datetime import datetime, timezone
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from functools import partial
import asyncio
import contextlib
import logging
import math
import os
import re
from app import censorship, mainstream
from app.identifiers import UUIDString, uuid_or_none
from app.database import get_db
from app.cache import (
    get_cache,
    set_cache,
    get_cache_async,
    set_cache_async,
    delete_cache,
    redis_client,
)
from app.models import (
    Track,
    Playlist,
    User,
    user_track_plays,
    user_track_skips,
    playlist_tracks,
    user_play_events,
    rec_impressions,
    recommendation_events,
)
from app.schemas import (
    ExternalTrackResponse,
    RecommendationResponse,
    TrackResponse,
    PlaylistResponse,
    RecommendationEventPayload,
)
from app.dependencies import get_current_active_user, get_current_admin_user
from app.genre_keywords import (
    build_keyword_filters,
    infer_genre_from_text,
    top_genre_keywords,
    weighted_explicit_genres,
)
from app.lang import dominant_is_cyrillic, is_foreign_script
from app.taste import make_relevance_check, track_check
from app.title_tags import build_tag_filters, build_title_tag_profile
from app.artist_genre import artists_matching_keywords
from app.cooccurrence import pair_scores, similar_track_ids
from app.discovery import discovery_ratio
from app.recommendation_cache import (
    claim_delivery,
    invalidate_recommendation_cache,
    mark_flow_signal,
    mark_negative_signal,
    recommendation_cache_key,
    remember_delivery,
    store_recommendations,
)
from app.diversity import cap_per_artist, diversity_rerank, interleave_artists, mmr, primary_artist_key, soft_artist_rerank, take_capped, take_overflow
from app.rec_ensemble import get_ensemble
from app.rec_rollout import (
    PIPELINE_VERSION,
    RANKER_VERSION,
    RETRIEVER_VERSION,
    rec_v2_assignment_for_user,
)
from app.rec_stats import record_feedback_event
from app.artist_utils import (
    artist_key,
    effective_artist_title,
    effective_track_artist_title,
)
from app.recommendation_scoring import (
    ALGORITHM_VERSION,
    SERVICE_POPULARITY_REFERENCE,
    fatigue_score,
    score_track,
    stable_jitter,
)
from app.acoustic_features import (
    weighted_centroid,
)
from app.playlist_signals import aggregate_playlist_origin, find_liked_playlist_id
from app.context_profile import build_context_profile, context_bonus, hour_bucket
from app.recommendation_telemetry import (
    ALLOWED_EVENT_TYPES,
    lookup_delivery_features,
    new_request_id,
    record_delivery,
    record_event,
    record_impression,
)
from app.recommendation_evaluation import admin_model_metrics, user_metrics
from app.neutral_recommendations import NEUTRAL_GENRES, neutral_tier
from app.routers import flow as flow_router

router = APIRouter()

logger = logging.getLogger(__name__)

# Рекомендации пересчитывать на каждый запрос дорого (несколько запросов с
# IN-списками и сортировками), а меняются они медленно — короткий кэш.
# Явные действия (лайк/скип) инвалидируют его сразу (см. tracks.py), TTL
# остаётся для пассивных прослушиваний.
_RECS_TTL = 300

# The home carousel must not be bounded by the materialized Track table.  Its
# external pool is intentionally smaller than Flow's because this endpoint is
# fetched during first paint, but it uses the same provider-backed retrieval
# primitives and caches. Acoustic data remains a reranking signal for local
# rows; playlist/history seeds provide catalogue coverage.
_EXTERNAL_SEED_TRACKS = 3
_EXTERNAL_ARTISTS = 4
_EXTERNAL_SIMILAR_ARTISTS = 2
# Мейнстрим-правило то же, что в волне (app/mainstream.py): у артиста не из
# любимых — только хиты. Сиды хитов похожих артистов (flow._similar_hits_pool)
# — любимые артисты, ротация по часу: пул ленты живёт ~80с, а пул хитов на сид
# кэшируется на 6 часов, так что ротация почти ничего не стоит.
_EXTERNAL_HITS_SEEDS = 2
# Ожидание Last.fm в фильтре ленты короче, чем в волне: главная чувствительна
# к задержке, а недождавшиеся артисты догреются фоном к следующему заходу.
_MAINSTREAM_WAIT = 1.0
# Внешний поиск новых треков по явно выбранным жанрам: по одному первому
# выбор остальных в ленту не попадал вовсе. Пулы тегов кэшируются, так что
# лишние жанры стоят запросов только на холодную.
_EXTERNAL_GENRES = 3
_EXTERNAL_POOL_FACTOR = 4

# Внешние источники — это сеть, и её отказ не должен стоить главной минуту.
# Замер: /api/recommendations/ отдавался 52.9с холодным против 39-68мс тёплого,
# потому что при недоступном SoundCloud api-v2 веер поисков уходил в фолбэк
# yt-dlp без ограничения по времени.
#
# _EXTERNAL_BUDGET ограничивает ОДНУ попытку, а cooldown не даёт платить этот
# бюджет заново на каждом промахе кэша: _RECS_TTL всего 300с, поэтому без него
# пользователь ловил длинный запрос раз в пять минут. Локальные рекомендации
# при открытом cooldown отдаются как обычно — деградируем в полноте выдачи,
# а не в доступности.
_EXTERNAL_BUDGET = 20
_EXTERNAL_COOLDOWN_KEY = "recs:external:cooldown"
_EXTERNAL_COOLDOWN_TTL = 120

# Сколько первый запрос ждёт внешний пул, прежде чем ответить локальной выдачей
# и досчитать пул фоном. Замер в живом контуре: cold с пулом 5-17с, без пула
# 0.07с — пул и есть весь вес холодного ответа, поэтому он не должен сидеть
# в критическом пути первого экрана. Фоновый пересчёт обновит кэш, так что
# первый же промах через POOL_WAIT получит полную выдачу.
#
# Ждать секунды бессмысленно: пул НИКОГДА не успевает за это время (минимум
# 5с сети до провайдеров), т.е. ожидание — это гарантированно потраченное
# впустую время первого экрана. Замер холодного /recommendations: 2.23с при
# WAIT=2.0 против 0.23с при WAIT=0.25 — выдача та же самая (локальная),
# разница целиком в простое. Оставляем минимум на случай, когда пул уже
# почти готов (тёплый Redis соседнего запроса).
_EXTERNAL_POOL_WAIT = float(os.getenv("RECS_EXTERNAL_POOL_WAIT", "0.25"))

# TTL деградировавшего (локального) ответа. Раньше он равнялся POOL_WAIT, но
# это связывало две несвязанные величины: с WAIT=0.25 кэш деградации получил
# бы int(0.25) = 0, т.е. «не кэшировать», и каждый запрос в окне прогрева
# заново гонял бы полный локальный ранкер. Держим ответ ровно столько, сколько
# реально нужно фоновой задаче, чтобы дописать пул.
_DEGRADED_TTL = int(os.getenv("RECS_DEGRADED_TTL", "15"))

# Сама фоновая задача живёт дольше request-таймаута клиента, поэтому помечаем
# её «pending» в Redis и не запускаем вторую, пока первая не завершилась
# (TTL страхует от зависшей навсегда метки).
_EXTERNAL_POOL_KEY = "recs:external:pool:user:{}"
_EXTERNAL_POOL_LOCK_TTL = 60

# Сегмент кэша провайдерских кандидатов: годен для ЛЮБОГО запроса того же
# юзера (сиды от его коллекции не зависят от limit/bucket), поэтому считается
# один раз и переиспользуется, пока не истёк. TTL равен бюджету плюс запас —
# провайдеры медленные, и платить 5-17с за каждый промах основного кэша
# (а он промахивается каждые 300с и при каждой смене hour-bucket) нельзя.
_EXTERNAL_POOL_TTL = _EXTERNAL_BUDGET + 60

# Вес сигнала вкуса (лайк/прослушивание/скип) экспоненциально затухает со
# временем вместо жёсткого "топ-N" по позиции/play_count — иначе у активных
# пользователей более ранний, но всё ещё любимый артист резко выпадает из
# профиля, стоит наиграть чуть больше истории поверх него (см. аналогичный
# фикс в flow.py). Полураспад — раз в столько дней сигнал слабеет вдвое;
# лимит выборки — защита от неограниченного запроса, не смысловая отсечка.
_TASTE_HALF_LIFE_DAYS = 14.0
_TASTE_QUERY_LIMIT = 1000

# Сигналы КУРИРОВАНИЯ (лайки, треки в собственных плейлистах) затухают
# ГОРАЗДО медленнее поведенческих (прослушивания/скипы) и не ниже
# пола. Поведенческий сигнал естественно обновляется (слушаешь — дата
# свежеет), а трек в плейлист заново не «передобавляют»: старая дата
# добавления не значит, что трек разонравился. С общим 14-дневным
# полураспадом плейлисты месячной давности практически переставали
# влиять на рекомендации — их артисты не дотягивали до порога доверия.
_CURATION_HALF_LIFE_DAYS = 90.0
_CURATION_DECAY_FLOOR = 0.5

# Артист с таким числом КУРИРОВАННЫХ треков (лайк/плейлист) считается
# доверенным НЕЗАВИСИМО от давности и весов: юзер дважды осознанно
# добавил его треки в коллекцию — это явное предпочтение, а не случайность.
_CURATED_TRUST_COUNT = 2

# Минимум треков артиста в собственных плейлистах, с которого плейлист считается
# курированием ЭТОГО артиста. Зеркало _PLAYLIST_ARTIST_MIN_TRACKS в flow.py:
# импорт приводит сотни имён сразу, и каждое становилось любимым с первого
# трека. Ниже порога трек остаётся положительным сигналом (и держит артиста в
# scope_artist_keys), но кураторского веса и приоритета не даёт.
_PLAYLIST_ARTIST_MIN_TRACKS = 3
# Imported playlists are nearly as intentional as likes at the track level.
# Artist catalogue/trust expansion still uses the separate three-track gate.
_PLAYLIST_IMPORTED_WEIGHT = 3.0
_PLAYLIST_WEAK_WEIGHT = _PLAYLIST_IMPORTED_WEIGHT

# Сколько треков одного артиста максимум допускать подряд в выдаче — без
# этого сортировка по play_count раз за разом выдаёт одних и тех же
# нескольких самых заигранных артистов вкуса.
_MAX_PER_ARTIST = 2

# Порог, с которого артист считается «доверенным» по одному лишь
# ПОЛОЖИТЕЛЬНОМУ сигналу (лайк/плейлист/повторы), без учёта скипов. Равен
# весу одного явного лайка (3.0) — т.е. одного явного «Мне нравится» или
# нескольких повторных прослушиваний достаточно. У доверенного артиста скипы
# больше не режут весь каталог (см. ниже) — только сам скипнутый трек, и он и
# так исключается из выдачи. У ещё НЕ доверенного скипы сильно влияют: он
# попадает в сид, только если положительный сигнал перевешивает скипы.
# Ручные плейлистные треки достигают порога быстрее — но только у артиста,
# набравшего _PLAYLIST_ARTIST_MIN_TRACKS: иначе один трек из импорта сам по
# себе перекрывал порог и объявлял постороннее имя доверенным.
_ARTIST_TRUST_THRESHOLD = 3.0

# Насколько положительный сигнал должен ПЕРЕВЕШИВАТЬ скипы, чтобы недоверенный
# артист попал в сид. Строгого `> 0` не хватает: оба сигнала лог-масштабные и
# сходятся почти вплотную (2 прослушивания = 2.10 против 3 скипов = 2.08), так
# что заскипанный артист проходил с перевесом 0.02 и тянул за собой весь свой
# каталог. Требуем внятного перевеса, а не арифметической ничьей.
_NET_TRUST_MARGIN = 1.0

# --- Дослушивания (completion из user_play_events) ---
# Средняя доля дослушивания уточняет бинарный play/skip: стабильно
# дослушиваемый трек — более сильный плюс, стабильно бросаемый на 10-30% —
# мягкий минус, даже если явного скипа (<25% и переключил) не было.
_COMPLETION_HI = 0.85   # >= — усиливаем вес прослушиваний трека
_COMPLETION_LO = 0.30   # <= — ослабляем и слегка штрафуем артиста
_COMPLETION_HI_BOOST = 1.3
_COMPLETION_LO_DAMP = 0.5
_COMPLETION_LO_ARTIST_PENALTY = 0.75

# Штраф артисту за ЯВНЫЙ дизлайк трека (POST /tracks/{id}/dislike): весомее
# случайного скипа и не затухает со временем — осознанное «не нравится» не
# должно растворяться через две недели. Зеркало _DISLIKE_ARTIST_PENALTY в
# flow.py: движка два, шкала весов у них общая.
_DISLIKE_ARTIST_PENALTY = 3.5

# ``User.discovery_ratio`` — мягкий prior в общем score. Он не резервирует
# позиции, а помогает близкому по релевантности новому артисту подняться.

# Доля от score самого похожего соседа, ниже которой co-occurrence-сосед
# считается шумом. Матрица строится с _MIN_COMMON=1 (иначе на малой базе она
# пустая), поэтому в хвосте лежат пары, склеенные ОДНИМ случайным общим
# слушателем. У реального юзера-рэпера топ-сосед имел score ~33, а хвост
# 0.8-1.4 — именно оттуда в выдачу приходили Ace of Base и Men At Work.
_NEIGHBOR_SCORE_FLOOR = 0.05

# --- Показы (rec_impressions) ---
# Трек, показанный в рекомендациях столько раз и ни разу не сыгранный,
# выпадает из выдачи — иначе проигнорированные рекомендации возвращаются
# снова и снова, пока юзер не сыграет их «случайно».
_IMPRESSION_FATIGUE_THRESHOLD = 4

# Верхняя граница limit: окно кандидатов растёт как limit*100, и каждый limit —
# отдельная запись кэша. Без границы один запрос с limit=10000 сканировал
# миллион строк.
_MAX_TRACK_LIMIT = 100
_MAX_PLAYLIST_LIMIT = 50

# --- Окно кандидатов из локального каталога ---
# Сколько строк максимум сканируется лёгким (без ORM-объектов) запросом, прежде
# чем выбрать окно кандидатов. SQL-предфильтр пропускает ВСЕ soundcloud-треки
# (их реальный артист живёт в названии, lower(artist) его не видит), поэтому
# без скана и Python-проверки скоупа окно `ORDER BY id LIMIT N` целиком
# занимали старейшие чужие SoundCloud-загрузки, а новые треки нужных артистов
# до ранжирования не доходили никогда.
_CANDIDATE_SCAN_LIMIT = int(os.getenv("RECS_CANDIDATE_SCAN_LIMIT", "20000"))

# --- Время суток ---
# Половина людей слушает разное утром и перед сном. События прослушивания в
# том же временном интервале, что текущий запрос (client_hour с фронта),
# дают артисту бонус — профиль мягко смещается к «вкусу этого времени дня».
def _hour_bucket(hour: Optional[int]) -> Optional[str]:
    return hour_bucket(hour)


def _varied_popular(
    db: Session,
    exclude_ids: set,
    need: int,
    keep=None,
    used: Optional[dict] = None,
    restrict_artists: Optional[set] = None,
    user_id: Optional[UUIDString] = None,
    exclude_select=None,
) -> list:
    """Добор тонкой персональной выдачи из релевантного популярного.
    Не фиксированный топ-N: у каждого юзера свой набор. Нейтральный холодный
    старт обрабатывается отдельно в _neutral_start_candidates.

    keep — предикат вкуса; передаётся, когда у юзера УЖЕ есть профиль. Без него
    этот путь был главной причиной нерелевантной выдачи: у слушателя русского
    рэпа он занимал большинство слотов глобальными хитами (Rick Astley, AC/DC,
    Hell March).

    used — сколько мест артисты уже заняли в собираемой выдаче. Без него лимит
    считался с нуля на каждом пути отбора и они складывались: 2 трека из
    основного пула + 1 сосед + 2 отсюда = до 5 треков одного артиста.

    restrict_artists — артисты, по которым у юзера есть свой сигнал. Track.play_count
    ОБЩИЙ на всех юзеров (инкрементится на любом прослушивании любым юзером), а
    владельца у трека нет, поэтому «популярное сервиса» возглавляет тот, кто
    последним импортировал большой плейлист, и его библиотека ехала в выдачу
    остальным. Передаётся вместе с keep (т.е. когда профиль есть).
    """
    if need <= 0:
        return []
    q = db.query(Track)
    if restrict_artists:
        q = q.filter(
            or_(func.lower(Track.artist).in_(restrict_artists), Track.source == "soundcloud")
        )
    if exclude_ids:
        q = q.filter(~Track.id.in_(exclude_ids))
    if exclude_select is not None:
        q = q.filter(~Track.id.in_(exclude_select))
    # С предикатом вкуса отсев жёстче, поэтому берём пул с большим запасом.
    window = max(need * (40 if keep else 5), 100)
    pool = [
        t
        for t in q.order_by(desc(Track.play_count)).limit(window).all()
        # Фильтр иностранного здесь и обещан docstring'ом, и нужен: холодный
        # старт не должен подсовывать стабильно скипаемые CJK/вьетнамские хиты.
        if (
            (not restrict_artists or artist_key(effective_track_artist_title(t)[0]) in restrict_artists)
            and not is_foreign_script(effective_track_artist_title(t)[1])
            and (keep is None or keep(t))
        )
    ]
    # Popularity is a bounded feature, not the ranking itself.  Freshness and
    # deterministic jitter keep a single global counter from monopolising the
    # fallback while still making cold start stable and reproducible.
    pool.sort(
        key=lambda t: (
            -score_track(t, user_id=user_id),
            stable_jitter(user_id, t.id),
            t.id,
        )
    )
    # Разнос по юзерам: у холодного юзера score_track глобален и даёт строгое
    # упорядочение без связей, поэтому stable_jitter как тай-брейк никогда не
    # срабатывал — все юзеры без профиля получали один и тот же список в одном
    # и том же порядке. Крутим отсортированное окно на стабильный сдвиг от
    # user_id: выдача остаётся детерминированной для юзера, но между юзерами
    # различаются и состав, и порядок. Популярность по-прежнему ведёт (окно
    # сверху вниз по score), меняется лишь точка входа.
    if user_id is not None and len(pool) > need:
        offset = int(stable_jitter(user_id, "varied-popular-rotation") * len(pool))
        pool = pool[offset:] + pool[:offset]
    return cap_per_artist(pool, _MAX_PER_ARTIST, used=used)[:need]


def _neutral_start_candidates(
    db: Session,
    *,
    exclude_ids: set[str],
    limit: int,
    user_id: UUIDString,
    excluded_artists: list[str],
) -> list[Track]:
    """Prefer approachable music before any explicit or behavioral taste exists."""
    if limit <= 0:
        return []
    query = db.query(Track)
    if exclude_ids:
        query = query.filter(~Track.id.in_(exclude_ids))
    window = max(100, limit * 20)
    query = query.order_by(
        desc(Track.unique_listener_count), desc(Track.play_count), Track.id,
    )
    # Retrieve neutral genres separately: a large imported niche library must
    # not push every neutral track outside the bounded popularity window.
    genre_key = func.replace(func.lower(func.trim(Track.genre)), "-", " ")
    tagged = query.filter(genre_key.in_(NEUTRAL_GENRES)).limit(window).all()
    fallback = query.limit(window).all()
    banned = {artist_key(name) for name in excluded_artists if artist_key(name)}
    tiers = {}
    pool = []
    for track in {t.id: t for t in (*tagged, *fallback)}.values():
        artist, _title = effective_track_artist_title(track)
        if artist_key(artist) in banned or primary_artist_key(artist) in banned:
            continue
        tier = neutral_tier(track)
        if tier is not None:
            tiers[track.id] = tier
            pool.append(track)
    # Neutrality and audience breadth lead. Small, stable variation among
    # similarly popular tracks gives newcomers different pages without
    # rotating unknown or niche material ahead of the neutral selection.
    pool.sort(
        key=lambda track: (
            tiers[track.id],
            -(track.unique_listener_count or 0),
            -(score_track(track, user_id=user_id) + 0.25 * stable_jitter(user_id, track.id)),
            track.id,
        )
    )
    return cap_per_artist(
        pool, _MAX_PER_ARTIST, artist_of=lambda t: effective_track_artist_title(t)[0],
    )[:limit]


def _rank_public_playlists(
    db: Session,
    *,
    current_user: User,
    preferred_genres: list[str] | None = None,
    preferred_artist_keys: set[str] | None = None,
    limit: int = 10,
) -> list[Playlist]:
    """Rank public playlists by taste overlap, engagement and freshness.

    Playlist recommendations used to be a newest-first list, which made the
    section unrelated to the track recommender and rewarded empty/new lists.
    We fetch a bounded pool with aggregates, then do the small overlap score in
    Python so the same code works on SQLite and PostgreSQL.
    """
    pool_limit = max(limit * 20, 100)
    wanted_genres = {str(value).strip().lower() for value in (preferred_genres or []) if value}
    wanted_artists = set(preferred_artist_keys or ())
    last_added_expr = func.max(playlist_tracks.c.added_at)

    def _aggregate_query():
        # Только чужие непустые плейлисты: свой плейлист рекомендовать
        # бессмысленно, а пустой выигрывал на свежести, не имея содержимого.
        return (
            db.query(
                Playlist,
                func.count(playlist_tracks.c.track_id).label("track_count"),
                func.coalesce(func.sum(Track.play_count), 0).label("engagement"),
                last_added_expr.label("last_added"),
            )
            .join(playlist_tracks, playlist_tracks.c.playlist_id == Playlist.id)
            .join(Track, Track.id == playlist_tracks.c.track_id)
            .filter(
                Playlist.is_public.is_(True),
                Playlist.is_liked.is_(False),
                Playlist.owner_id != current_user.id,
            )
            .group_by(Playlist.id)
        )

    # Два источника пула вместо первых pool_limit по id (старейшие плейлисты,
    # новые не попадали никогда): недавно пополнявшиеся и те, где есть
    # артисты/жанры вкуса. Окончательный порядок всё равно решает _playlist_score.
    rows = (
        _aggregate_query()
        .order_by(desc(func.coalesce(last_added_expr, Playlist.created_at)), desc(Playlist.id))
        .limit(pool_limit)
        .all()
    )
    taste_filters = []
    if wanted_artists:
        taste_filters.append(func.lower(Track.artist).in_(wanted_artists))
    if wanted_genres:
        taste_filters.append(func.lower(Track.genre).in_(wanted_genres))
    if taste_filters:
        seen_ids = {playlist.id for playlist, *_ in rows}
        taste_ids = [
            playlist_id
            for (playlist_id,) in db.query(playlist_tracks.c.playlist_id)
            .join(Track, Track.id == playlist_tracks.c.track_id)
            .join(Playlist, Playlist.id == playlist_tracks.c.playlist_id)
            .filter(
                Playlist.is_public.is_(True),
                Playlist.is_liked.is_(False),
                Playlist.owner_id != current_user.id,
                or_(*taste_filters),
            )
            .group_by(playlist_tracks.c.playlist_id)
            .order_by(desc(func.count()), desc(playlist_tracks.c.playlist_id))
            .limit(pool_limit)
            .all()
            if playlist_id not in seen_ids
        ]
        if taste_ids:
            rows += _aggregate_query().filter(Playlist.id.in_(taste_ids)).all()
    if not rows:
        return []

    playlist_ids = [playlist.id for playlist, *_ in rows]
    details = (
        db.query(
            playlist_tracks.c.playlist_id,
            Track.artist,
            Track.title,
            Track.album,
            Track.source,
            Track.genre,
        )
        .join(Track, Track.id == playlist_tracks.c.track_id)
        .filter(playlist_tracks.c.playlist_id.in_(playlist_ids))
        .all()
    )
    by_playlist: dict[str, list[tuple[str, str | None]]] = {}
    for playlist_id, artist, title, album, source, genre in details:
        effective_artist, _effective_title = effective_artist_title(
            title or "",
            artist or "",
            source=source or "",
            album=album or "",
        )
        by_playlist.setdefault(playlist_id, []).append((effective_artist, genre))

    now = datetime.now(timezone.utc)

    def _playlist_score(row) -> tuple:
        playlist, track_count, engagement, last_added = row
        items = by_playlist.get(playlist.id, [])
        size = max(1, int(track_count or 0))
        artist_overlap = sum(
            1 for artist, _genre in items if artist_key(artist) in wanted_artists
        ) / size
        genre_overlap = sum(
            1
            for _artist, genre in items
            if genre and str(genre).strip().lower() in wanted_genres
        ) / size
        timestamp = last_added or playlist.updated_at or playlist.created_at
        if timestamp is None:
            freshness = 0.0
        else:
            if timestamp.tzinfo is None:
                timestamp = timestamp.replace(tzinfo=timezone.utc)
            freshness = math.exp(
                -max(0.0, (now - timestamp).total_seconds() / 86400.0) / 180.0
            )
        engagement_score = math.tanh(math.log1p(max(0, int(engagement or 0))) / 5.0)
        score = 2.2 * artist_overlap + 1.1 * genre_overlap + 0.45 * engagement_score + 0.25 * freshness
        return (-score, stable_jitter(current_user.id, f"playlist:{playlist.id}"), playlist.id)

    return [playlist for playlist, *_ in sorted(rows, key=_playlist_score)[:limit]]


def _playlist_taste_artist_keys(db: Session, user: User) -> set[str]:
    """Артисты вкуса для ранжирования плейлистов без полного расчёта треков."""
    keys = {artist_key(name) for name in (user.preferred_artists or [])}
    rows = (
        db.query(Track.artist, Track.title, Track.source, Track.album)
        .join(playlist_tracks, playlist_tracks.c.track_id == Track.id)
        .join(Playlist, Playlist.id == playlist_tracks.c.playlist_id)
        .filter(Playlist.owner_id == user.id)
        .order_by(desc(playlist_tracks.c.added_at))
        .limit(_TASTE_QUERY_LIMIT)
        .all()
    )
    rows += (
        db.query(Track.artist, Track.title, Track.source, Track.album)
        .join(user_track_plays, user_track_plays.c.track_id == Track.id)
        .filter(
            user_track_plays.c.user_id == user.id,
            user_track_plays.c.play_count >= 2,
        )
        .order_by(desc(user_track_plays.c.last_played))
        .limit(_TASTE_QUERY_LIMIT)
        .all()
    )
    for artist, title, source, album in rows:
        keys.add(
            artist_key(
                effective_artist_title(
                    title or "", artist or "", source=source or "", album=album or ""
                )[0]
            )
        )
    return {key for key in keys if key}


def _decay(ts, half_life_days: float = _TASTE_HALF_LIFE_DAYS) -> float:
    if ts is None:
        return 1.0
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=timezone.utc)
    age_days = max(0.0, (datetime.now(timezone.utc) - ts).total_seconds() / 86400)
    return 0.5 ** (age_days / half_life_days)


def _curation_decay(ts) -> float:
    """Затухание для сигналов курирования: медленное и с полом.
    Свежедобавленное всё ещё весомее старого (вкус дрейфует), но старое
    никогда не обнуляется — коллекция остаётся коллекцией."""
    return max(_CURATION_DECAY_FLOOR, _decay(ts, _CURATION_HALF_LIFE_DAYS))


async def _external_recommendation_pool(
    request: Request,
    *,
    liked: list,
    playlisted: list,
    played: list,
    preferred_artists: list[str],
    preferred_genres: list[str],
    limit: int,
    excluded_external: set[tuple[str, str]],
    excluded_track_keys: Optional[set[tuple[str, str]]] = None,
    hits_seed_artists: tuple = (),
) -> list[ExternalTrackResponse]:
    """Retrieve provider candidates from the user's actual collection signals.

    This is deliberately a retrieval helper, not a second ranker.  Imported
    playlists can contain thousands of tracks while the local DB may only
    materialize a fraction of them; using their artist/title/genre seeds keeps
    recommendations useful before any acoustic backfill is complete.
    """
    # Провайдеры недавно не уложились в бюджет — не платим его снова, отдаём
    # только локальную выдачу (см. _EXTERNAL_COOLDOWN_TTL).
    if await get_cache_async(_EXTERNAL_COOLDOWN_KEY):
        return []

    seed_tracks: list[tuple[str, str]] = []
    seen_tracks: set[tuple[str, str]] = set()
    for track, _added_at in liked:
        seed_tracks.append(effective_track_artist_title(track))
    for track, _added_at, _origin in playlisted:
        seed_tracks.append(effective_track_artist_title(track))
    for track, _play_count, _last_played in played:
        seed_tracks.append(effective_track_artist_title(track))

    deduped_seeds = []
    for artist, title in seed_tracks:
        key = (artist_key(artist), str(title or "").strip().lower())
        if not key[0] or not key[1] or key in seen_tracks:
            continue
        seen_tracks.add(key)
        deduped_seeds.append((artist, title))
        if len(deduped_seeds) >= _EXTERNAL_SEED_TRACKS:
            break

    artist_seeds = list(preferred_artists)
    artist_seeds.extend(
        effective_track_artist_title(track)[0] for track, _added_at in liked
    )
    artist_seeds.extend(
        effective_track_artist_title(track)[0]
        for track, _added_at, _origin in playlisted
    )
    artist_seeds.extend(
        effective_track_artist_title(track)[0]
        for track, _play_count, _last_played in played
    )
    deduped_artists = []
    seen_artists = set()
    for artist in artist_seeds:
        key = artist_key(artist)
        if not key or key in seen_artists:
            continue
        seen_artists.add(key)
        deduped_artists.append(artist)
        if len(deduped_artists) >= _EXTERNAL_ARTISTS:
            break

    playlist_artist_counts = Counter(
        artist_key(effective_track_artist_title(track)[0])
        for track, _added_at, _origin in playlisted
    )
    manual_playlist_artists = {
        artist_key(effective_track_artist_title(track)[0])
        for track, _added_at, origin in playlisted
        if str(origin or "manual").lower() == "manual"
    }
    explicit_artist_keys = {artist_key(value) for value in preferred_artists}
    liked_artist_keys = {
        artist_key(effective_track_artist_title(track)[0])
        for track, _added_at in liked
    }

    # A manually curated playlist or a liked/preferred artist is an explicit
    # enough signal to browse its provider catalogue immediately. Imported
    # tracks carry the same track-level weight, but a single imported track gets
    # only track-level similarity; an artist catalogue/graph opens after three
    # imported tracks.
    catalog_artists = []
    similar_artists = []
    for artist in deduped_artists:
        key = artist_key(artist)
        is_curated = (
            key in explicit_artist_keys
            or key in liked_artist_keys
            or key in manual_playlist_artists
        )
        if is_curated or playlist_artist_counts.get(key, 0) >= 3:
            catalog_artists.append(artist)
        if (
            is_curated or playlist_artist_counts.get(key, 0) >= 3
        ) and len(similar_artists) < _EXTERNAL_SIMILAR_ARTISTS:
            similar_artists.append(artist)
        if len(catalog_artists) >= _EXTERNAL_ARTISTS:
            break

    jobs = []
    # Хиты похожих артистов — первыми: результат режется по лимиту в порядке
    # пулов, а это ровно то, чего лента должна давать больше всего.
    if mainstream.available():
        for artist in hits_seed_artists:
            jobs.append(flow_router._similar_hits_pool(request, artist))
    for artist, title in deduped_seeds:
        jobs.append(flow_router._lastfm_pool(request, artist, title))
    for artist in catalog_artists:
        jobs.append(flow_router._favorite_artist_pool(request, artist))
    for artist in similar_artists:
        jobs.append(flow_router._similar_pool(artist))
    for genre in list(dict.fromkeys(preferred_genres))[:_EXTERNAL_GENRES]:
        jobs.append(flow_router._tag_pool(request, genre))
    if not jobs:
        return []

    try:
        pools = await asyncio.wait_for(
            asyncio.gather(*jobs, return_exceptions=True),
            timeout=_EXTERNAL_BUDGET,
        )
    except asyncio.TimeoutError:
        await set_cache_async(
            _EXTERNAL_COOLDOWN_KEY, 1, expire=_EXTERNAL_COOLDOWN_TTL
        )
        logger.warning(
            "external recommendation pool exceeded %ss, cooling down for %ss",
            _EXTERNAL_BUDGET,
            _EXTERNAL_COOLDOWN_TTL,
        )
        return []

    # Все источники до одного упали — сеть/провайдеры лежат. Следующий промах
    # кэша не должен снова ждать их по кругу.
    if all(isinstance(pool, Exception) for pool in pools):
        await set_cache_async(
            _EXTERNAL_COOLDOWN_KEY, 1, expire=_EXTERNAL_COOLDOWN_TTL
        )
        logger.warning(
            "every external recommendation source failed, cooling down for %ss",
            _EXTERNAL_COOLDOWN_TTL,
        )
        return []

    result: list[ExternalTrackResponse] = []
    seen: set[str] = set()
    seen_track_keys = set(excluded_track_keys or ())
    base_url = str(request.base_url).rstrip("/")
    for pool in pools:
        if isinstance(pool, Exception):
            continue
        for item in pool:
            identity = f"{item.source}:{item.external_id}"
            key = (item.source, item.external_id)
            track_key = flow_router._norm_key(
                *effective_track_artist_title(item)
            )
            if identity in seen or key in excluded_external:
                continue
            if track_key in seen_track_keys and all(track_key):
                continue
            if item.source == "ytmusic" and item.external_id and not item.stream_url:
                item.stream_url = f"{base_url}/api/ytdlp/stream/{item.external_id}"
            seen.add(identity)
            if all(track_key):
                seen_track_keys.add(track_key)
            result.append(item)
            if len(result) >= max(limit * _EXTERNAL_POOL_FACTOR, limit):
                # ytmusic — только метаданные: греем поиск аудио-эквивалентов
                # (см. ytdlp._schedule_audio_matches).
                flow_router.ytdlp._schedule_audio_matches(result)
                return result
    flow_router.ytdlp._schedule_audio_matches(result)
    return result


# Ссылки на фоновые задачи: без сильной ссылки event loop может собрать задачу
# сборщиком мусора до её завершения (см. предупреждение в документации
# asyncio.create_task).
_background_pool_tasks: set = set()

# Отдельный пул под _compute_recommendations. ЕГО потоки блокируются в
# pool_fetch().result(), ожидая корутину на event loop, а сам loop тем временем
# зовёт asyncio.to_thread (NX-лок в _external_pool_cached) из ДЕФОЛТНОГО
# экзекьютора. Если бы оба шли через default executor, насыщение его потоками
# заблокированными pool_fetch намертво вешало бы loop: to_thread не находит
# свободный поток, а занятые ждут именно loop. Разделение экзекьюторов снимает
# зависимость. Размер меньше default-минимума: каждый поток ест connection из
# пула SQLAlchemy (DB_POOL_SIZE+overflow на воркера).
_COMPUTE_EXECUTOR = ThreadPoolExecutor(
    max_workers=int(os.getenv("RECS_COMPUTE_THREADS", "16")),
    thread_name_prefix="recs-compute",
)


async def _external_pool_cached(request, **pool_kwargs) -> tuple[list, bool]:
    """Кэшированный внешний пул: не держит провайдеров в критическом пути.

    Холодный пересчёт пула (Last.fm/YouTube Music/SoundCloud) — это весь вес
    холодного ответа /recommendations: локальный ранкер отрабатывает за ~0.1с,
    а пул 5-17с. Схема:

    * пул в кэше — отдаём мгновенно, полный ранкер отрабатывает синхронно;
    * пул считают прямо сейчас — ждём _EXTERNAL_POOL_WAIT и отдаём;
    * пул не успел — НЕ отменяем его, а досчитываем фоном (внешние вызовы
      уже оплачены, .cancel() выбросил бы их впустую) и отвечаем без внешних
      кандидатов. Фоновая задача пишет кэш пула, и следующий запрос получает
      полную выдачу.
    * пул уже кто-то греет — не ждём и не дублируем вызовы провайдерам.

    Возвращает (пул, деградация). Ответ с деградацией пишется в основной кэш
    коротким TTL — иначе «тощая» выдача закрепилась бы на полные 300с.
    """
    user_id = pool_kwargs.pop("user_id")
    key = _EXTERNAL_POOL_KEY.format(user_id)
    cached = await get_cache_async(key)
    if cached is not None:
        return [ExternalTrackResponse(**item) for item in cached], False

    # Cooldown проверяется ЗДЕСЬ, а не только внутри _external_recommendation_pool.
    # Там он тоже есть, но туда мы попадаем уже после взятия лока и создания
    # задачи — и платим полный POOL_WAIT простоя за корутину, которая гарантированно
    # вернёт []. Провайдеры уже признаны мёртвыми на _EXTERNAL_COOLDOWN_TTL,
    # ждать от них нечего.
    if await get_cache_async(_EXTERNAL_COOLDOWN_KEY):
        return [], True

    # NX-лок, а не get+set: главная дёргает /recommendations и
    # /recommendations/playlists одновременно, и без атомарности оба запроса
    # запускали бы один и тот же веер вызовов к провайдерам.
    lock_key = key + ":lock"

    def _try_lock() -> bool:
        try:
            return bool(
                redis_client.set(lock_key, 1, nx=True, ex=_EXTERNAL_POOL_LOCK_TTL)
            )
        except Exception:  # noqa: BLE001 — Redis недоступен: считаем без лока
            return True

    if not await asyncio.to_thread(_try_lock):
        # Кто-то уже греет — ждущий ответит без пула, фоновый прогрев допишет.
        return [], True

    task = asyncio.create_task(
        _external_recommendation_pool(request, **pool_kwargs)
    )
    try:
        pool = await asyncio.wait_for(
            asyncio.shield(task), timeout=_EXTERNAL_POOL_WAIT
        )
    except asyncio.TimeoutError:
        # Задача продолжает работу; по завершении пишет кэш и снимает лок.
        _background_pool_tasks.add(task)

        def _persist(t):
            _background_pool_tasks.discard(task)
            try:
                result = t.result()
            except Exception:  # noqa: BLE001 — фоновая задача не должна ронять loop
                logger.exception("external pool background warmup failed")
                result = []
            _external_pool_store(key, result)
            delete_cache(lock_key)

        task.add_done_callback(_persist)
        return [], True
    except Exception:
        # Сбой самого пула не должен 500-ить главную — отдаём локальную выдачу.
        delete_cache(lock_key)
        logger.exception("external recommendation pool failed")
        return [], True
    delete_cache(lock_key)
    _external_pool_store(key, pool)
    return pool, False


def _external_pool_store(key: str, pool: list) -> None:
    # Пустой пул кэшируем короче: это либо нет сигналов (дёшево пересчитать),
    # либо провайдеры легли (cooldown отработал — дадим им подняться скорее).
    expire = _EXTERNAL_POOL_TTL if pool else _EXTERNAL_COOLDOWN_TTL
    try:
        set_cache(key, [t.model_dump(mode="json") for t in pool], expire=expire)
    except Exception:  # noqa: BLE001 — кэш не должен ронять выдачу
        logger.exception("external pool cache store failed")


def _collection_exclude_select(user_id: UUIDString):
    """Вся коллекция юзера (плейлисты, включая «Понравившиеся», повторные
    прослушивания) плюс скипнутое — единым UNION-подзапросом.

    Раньше исключение шло литеральным `id IN (сотни значений)` в тексте
    запроса; подзапрос Postgres планирует как anti-join по индексам — дешевле
    и не раздувает SQL."""
    own_playlists = (
        select(playlist_tracks.c.track_id)
        .select_from(
            playlist_tracks.join(Playlist, Playlist.id == playlist_tracks.c.playlist_id)
        )
        .where(Playlist.owner_id == user_id)
    )
    plays = select(user_track_plays.c.track_id).where(
        user_track_plays.c.user_id == user_id,
        user_track_plays.c.play_count >= 2,
    )
    skips = select(user_track_skips.c.track_id).where(
        user_track_skips.c.user_id == user_id
    )
    return union(own_playlists, plays, skips)


def _scoped_window(
    db: Session,
    query,
    *,
    scope_keys: Optional[set],
    window: int,
    context: str,
) -> list:
    """Окно кандидатов из запроса без смещения к старым id.

    Сначала лёгкий скан колонок (без ORM и acoustic_features), проверка скоупа
    по ЭФФЕКТИВНОМУ артисту — та же, что раньше шла уже после LIMIT, — и только
    потом отбор окна и загрузка объектов. Порядок окна — стабильный хэш от
    контекста (юзер + день): выдачу можно воспроизвести офлайн, но набор
    ротируется, а не застывает на первых N id таблицы.
    """
    rows = (
        query.with_entities(
            Track.id, Track.artist, Track.title, Track.source, Track.album
        )
        .order_by(desc(Track.created_at), Track.id)
        .limit(_CANDIDATE_SCAN_LIMIT)
        .all()
    )
    ids = [
        track_id
        for track_id, artist, title, source, album in rows
        if not scope_keys
        or artist_key(
            effective_artist_title(
                title or "", artist or "", source=source or "", album=album or ""
            )[0]
        )
        in scope_keys
    ]
    if len(ids) > window:
        ids = sorted(ids, key=lambda track_id: stable_jitter(context, track_id))[:window]
    if not ids:
        return []
    return db.query(Track).filter(Track.id.in_(ids)).order_by(Track.id).all()


def _compute_recommendations(
    request: Request,
    current_user: User,
    db: Session,
    *,
    limit: int,
    request_id: str,
    ranking_now: datetime,
    bucket: Optional[str],
    cache_key: str,
    pool_fetch,
    hits_fetch=None,
) -> RecommendationResponse:
    """Всё тело эндпоинта /recommendations: синхронно, НО не на event loop.

    Здесь сотни миллисекунд синхронного SQLAlchemy; в async def это блокировало
    loop целиком, и конкурентные запросы сериализовались (замер: 10 одновременных
    холодных расчётов — по ~1с каждый). get_recommendations запускает эту
    функцию в тредпуле (asyncio.to_thread), а единственный сетевой шаг — внешний
    пул — подтягивается через pool_fetch: мост run_coroutine_threadsafe на
    основной loop, чтобы фоновый прогрев и 2с-таймаут ожидания работали как
    раньше.
    """
    # hour — локальный час клиента (таймзона юзера серверу неизвестна).
    # Кэш сегментируем по временному интервалу: утренняя и вечерняя выдачи
    # различаются и не должны перетирать друг друга.
    cached = get_cache(cache_key)
    if cached is not None:
        # A cached candidate list is reusable, but a delivery is not.  Give
        # every response its own request id/positions so feedback can be
        # attributed to the actual viewport session rather than the cache fill.
        # Повторная отдача в окне DELIVERY_DEDUP_TTL — та же выдача: берём её
        # request_id и строк показа не пишем (см. recommendation_cache).
        existing_request_id = claim_delivery(current_user.id, cache_key, request_id)
        if existing_request_id:
            request_id = existing_request_id
        cached_payload = dict(cached)
        cached_tracks = []
        cached_scores = {}
        for position, item in enumerate(cached_payload.get("tracks", [])):
            item = dict(item)
            item.update(
                {
                    "recommendation_id": request_id,
                    "recommendation_surface": "library",
                    "recommendation_position": position,
                    # Cache entries can outlive a model rollout.  Never let
                    # an old cached attribution label leak into the response
                    # or disagree with the delivery row written below.
                    "recommendation_model_version": ALGORITHM_VERSION,
                }
            )
            cached_tracks.append(item)
            if (
                item.get("source") == "ytmusic"
                and item.get("external_id")
                and not item.get("stream_url")
            ):
                item["stream_url"] = (
                    f"{str(request.base_url).rstrip('/')}/api/ytdlp/stream/"
                    f"{item['external_id']}"
                )
            if item.get("id") is not None and item.get("recommendation_score") is not None:
                cached_scores[item["id"]] = item["recommendation_score"]
        cached_payload["tracks"] = cached_tracks
        if not existing_request_id:
            record_delivery(
                db,
                user_id=current_user.id,
                items=cached_tracks,
                surface="library",
                request_id=request_id,
                scores=cached_scores,
                algorithm_version=ALGORITHM_VERSION,
            )
            db.commit()
        return RecommendationResponse(**cached_payload)

    # Get user's liked tracks and frequently played tracks
    liked_playlist_id = find_liked_playlist_id(db, current_user.id)
    liked = []
    if liked_playlist_id is not None:
        liked = (
            db.query(Track, playlist_tracks.c.added_at)
            .join(playlist_tracks, playlist_tracks.c.track_id == Track.id)
            .filter(playlist_tracks.c.playlist_id == liked_playlist_id)
            .order_by(desc(playlist_tracks.c.added_at))
            .limit(_TASTE_QUERY_LIMIT)
            .all()
        )
    liked_track_ids = [t.id for t, _added_at in liked]

    # Треки из СОБСТВЕННЫХ (не is_liked) плейлистов учитываем как сигнал вкуса:
    # ручное курирование весит сильнее импорта. Их также исключаем из выдачи,
    # поскольку они уже в коллекции. Трек может быть в нескольких
    # плейлистах — дедуп по Track.id, берём самое свежее добавление.
    playlisted = (
        db.query(
            Track,
            func.max(playlist_tracks.c.added_at).label("added_at"),
            aggregate_playlist_origin().label("playlist_origin"),
        )
        .join(playlist_tracks, playlist_tracks.c.track_id == Track.id)
        .join(Playlist, Playlist.id == playlist_tracks.c.playlist_id)
        .filter(Playlist.owner_id == current_user.id, Playlist.is_liked == False)
        .group_by(Track.id)
        .order_by(desc("added_at"))
        .limit(_TASTE_QUERY_LIMIT)
        .all()
    )
    playlisted_track_ids = [t.id for t, *_ in playlisted]

    # Часто играемые: только с реальным весом (>=2 проигрываний), иначе разовые
    # клики из поиска засоряют сид и тянут в выдачу случайных артистов.
    played = (
        db.query(Track, user_track_plays.c.play_count, user_track_plays.c.last_played)
        .join(user_track_plays, user_track_plays.c.track_id == Track.id)
        .filter(
            user_track_plays.c.user_id == current_user.id,
            user_track_plays.c.play_count >= 2,
        )
        .order_by(desc(user_track_plays.c.last_played))
        .limit(_TASTE_QUERY_LIMIT)
        .all()
    )
    played_track_ids = [t.id for t, _pc, _lp in played]

    # Скипы — негативный сигнал: сам трек исключаем из выдачи, а артистам считаем
    # чистый вес (лайк/повторы против скипов), чтобы отсеять надоевших.
    skipped = (
        db.query(
            Track.id,
            Track.artist,
            user_track_skips.c.skip_count,
            user_track_skips.c.last_skipped,
            user_track_skips.c.disliked,
        )
        .join(user_track_skips, user_track_skips.c.track_id == Track.id)
        .filter(user_track_skips.c.user_id == current_user.id)
        .order_by(desc(user_track_skips.c.last_skipped))
        .limit(_TASTE_QUERY_LIMIT)
        .all()
    )
    skipped_track_ids = {row[0] for row in skipped}
    skip_by_track = {row[0]: row for row in skipped}
    skipped_meta = {
        track_id: effective_artist_title(title, artist, source=source, album=album)
        for track_id, artist, title, source, album in db.query(
            Track.id,
            Track.artist,
            Track.title,
            Track.source,
            Track.album,
        ).filter(Track.id.in_(skipped_track_ids)).all()
    }

    # Средняя доля дослушивания по трекам юзера (из лога событий) — уточняет
    # бинарный play/skip: см. комментарий у _COMPLETION_*.
    completion_rows = db.execute(
        select(
            user_play_events.c.track_id,
            func.avg(user_play_events.c.completion).label("avg_c"),
            func.count().label("cnt"),
        )
        .where(
            user_play_events.c.user_id == current_user.id,
            user_play_events.c.completion.isnot(None),
        )
        .group_by(user_play_events.c.track_id)
        .limit(_TASTE_QUERY_LIMIT)
    ).all()
    completion_by_track = {tid: (float(avg_c), int(cnt)) for tid, avg_c, cnt in completion_rows}

    # «Уставшие» показы: трек показывался в рекомендациях >= порога раз и так
    # и не был сыгран (строка удаляется при /play) — больше не показываем.
    fatigue_rows = db.execute(
        select(
            rec_impressions.c.track_id,
            rec_impressions.c.shown_count,
            rec_impressions.c.last_shown,
        ).where(rec_impressions.c.user_id == current_user.id)
    ).all()
    fatigue_by_track = {
        track_id: fatigue_score(shown_count, last_shown, now=ranking_now)
        for track_id, shown_count, last_shown in fatigue_rows
        if track_id is not None
    }
    fatigued_ids = {
        track_id for track_id, level in fatigue_by_track.items()
        if level >= 0.35
    }

    # Combine liked, played and playlisted track IDs (всё это уже в коллекции
    # юзера — исключаем из выдачи и используем как сигнал вкуса).
    user_track_ids = list(set(liked_track_ids + played_track_ids + playlisted_track_ids))
    # Явные предпочтения из онбординга должны работать до первого лайка или
    # прослушивания. Иначе новый пользователь всегда попадал в холодный старт
    # и получал глобально популярное, независимо от выбранного жанра.
    preferred_genres = list(current_user.preferred_genres or [])
    preferred_artists = list(current_user.preferred_artists or [])
    has_explicit_preferences = bool(preferred_genres or preferred_artists)

    recommended_tracks = []
    # These collections are deliberately initialized before the warm/cold
    # branch.  Telemetry and fallback ranking must not depend on ``locals()``
    # or on whether a user happened to have a taste profile.
    artist_keys = []
    known_artist_keys = set()
    artist_positive = {}
    artist_skip_penalty = {}
    genres = list(preferred_genres)
    score_by_track = {}
    # Прошёл ли трек мейнстрим-фильтр — в features отдачи (только проверенные).
    hit_features: dict = {}
    context_profile = build_context_profile(db, current_user.id, bucket, now=ranking_now)

    # Curated local playlists are the strongest content signal, imported
    # collections remain useful but deliberately carry less confidence.
    profile_rows = []
    for track, added_at in liked:
        profile_rows.append((track.acoustic_features, 3.0 * _curation_decay(added_at)))
    for track, added_at, origin in playlisted:
        playlist_weight = (
            3.0
            if str(origin or "manual").lower() == "manual"
            else _PLAYLIST_IMPORTED_WEIGHT
        )
        profile_rows.append(
            (track.acoustic_features, playlist_weight * _curation_decay(added_at))
        )
    for track, play_count, last_played in played:
        profile_rows.append(
            (
                track.acoustic_features,
                (1.0 + math.log1p(play_count or 1)) * _decay(last_played),
            )
        )
    acoustic_profile = weighted_centroid(profile_rows)

    excluded_external: set[tuple[str, str]] = set()
    excluded_track_keys: set[tuple[str, str]] = set()
    def _exclude_identity(source, external_id, artist, title, album=None) -> None:
        if source and external_id:
            excluded_external.add((source, external_id))
        track_key = flow_router._norm_key(
            *effective_artist_title(
                title or "", artist or "", source=source or "", album=album or ""
            )
        )
        if all(track_key):
            excluded_track_keys.add(track_key)

    # Вся коллекция (плейлисты, повторные прослушивания, скипы), а не первые
    # _TASTE_QUERY_LIMIT строк сигналов вкуса: у юзера с большим импортом
    # внешний пул иначе возвращал треки, которые уже лежат у него в плейлистах.
    # Лёгкие колонки, без ORM-объектов — строк могут быть тысячи.
    # Тот же набор id исключает и локальные кандидаты: user_track_ids ниже
    # собран из урезанных лимитом списков, и добор популярным возвращал юзеру
    # его же старые треки из большого импорта.
    collection_track_ids: set[str] = set()
    for track_id, source, external_id, artist, title, album in (
        db.query(
            Track.id, Track.source, Track.external_id, Track.artist, Track.title, Track.album
        )
        .filter(Track.id.in_(_collection_exclude_select(current_user.id)))
        .all()
    ):
        collection_track_ids.add(track_id)
        _exclude_identity(source, external_id, artist, title, album)
    # Нематериализованные внешние треки: решает ПОСЛЕДНЕЕ событие по треку.
    # Раньше учитывались только skip/dislike, и снятый дизлайк (undislike) или
    # последующий лайк не возвращали трек в выдачу.
    external_feedback_rows = db.execute(
        select(
            recommendation_events.c.source,
            recommendation_events.c.external_id,
            recommendation_events.c.artist,
            recommendation_events.c.title,
            recommendation_events.c.event_type,
        ).where(
            recommendation_events.c.user_id == current_user.id,
            recommendation_events.c.event_type.in_(
                ("skip", "dislike", "undislike", "like")
            ),
            recommendation_events.c.source.isnot(None),
            recommendation_events.c.external_id.isnot(None),
        ).order_by(
            recommendation_events.c.occurred_at.desc(),
            recommendation_events.c.id.desc(),
        ).limit(_TASTE_QUERY_LIMIT)
    ).all()
    latest_feedback_seen: set[tuple[str, str]] = set()
    for source, external_id, artist, title, event_type in external_feedback_rows:
        if (source, external_id) in latest_feedback_seen:
            continue
        latest_feedback_seen.add((source, external_id))
        if event_type in ("skip", "dislike"):
            _exclude_identity(source, external_id, artist, title)
    # Release the request's read connection while providers/Redis are queried.
    # Keep loaded ORM attributes alive because the same session continues with
    # local ranking and telemetry after retrieval completes.
    db.expire_on_commit = False
    db.commit()
    # Пул не сидит в критическом пути: холодный расчёт 5-17с (сеть до
    # Last.fm/YT/SoundCloud) против ~0.1с всего остального. Ждём только
    # _EXTERNAL_POOL_WAIT, дальше отдаём локальную выдачу, пул догреется
    # фоном (см. _external_pool_cached). pool_fetch — мост к основному
    # event loop: сама корутина пула асинхронная.
    # Любимые артисты — те же, что в волне (flow.deep_catalog_artist_keys).
    deep_catalog_keys = set(
        flow_router.deep_catalog_artist_keys(
            flow_router._collection_rows(db, current_user.id),
            preferred=preferred_artists,
        )
    )
    hits_anchor = deep_catalog_keys or {
        primary_artist_key(effective_track_artist_title(track)[0])
        for track, _added_at in liked
    }
    hits_context = f"home-hits:{current_user.id}:{ranking_now:%Y%m%d%H}"
    hits_seed_artists = tuple(
        sorted(
            (a for a in hits_anchor if a),
            key=lambda value: stable_jitter(hits_context, value),
            reverse=True,
        )[:_EXTERNAL_HITS_SEEDS]
    )
    external_candidates, external_degraded = pool_fetch(
        hits_seed_artists=hits_seed_artists,
        liked=liked,
        playlisted=playlisted,
        played=played,
        preferred_artists=preferred_artists,
        preferred_genres=preferred_genres,
        limit=limit,
        excluded_external=excluded_external,
        excluded_track_keys=excluded_track_keys,
        user_id=current_user.id,
    )

    # Тот же ползунок, что и в волне, без поправки на приём новых артистов.
    library_discovery = discovery_ratio(current_user)

    def _candidate_score(track, content_bonus: Optional[float] = None) -> float:
        is_external = uuid_or_none(getattr(track, "id", None)) is None
        if content_bonus is None:
            content_bonus = 0.08 if is_external else 0.0
        row = skip_by_track.get(track.id)
        completion = completion_by_track.get(track.id)
        effective_artist, _effective_title = effective_track_artist_title(track)
        effective_key = artist_key(effective_artist)
        # «Новый» — артист, по которому у юзера нет НИКАКОГО сигнала. Раньше
        # новым считался любой недоверенный, и артист, недобравший доверия
        # из-за скипов, получал бонусы новизны и discovery_ratio.
        is_novel_artist = (
            effective_key not in artist_positive
            and effective_key not in artist_skip_penalty
        )
        # Скипы артиста режут близость, пока он не доверенный. У доверенного
        # (см. artist_keys) скипы работают только на уровне трека — так же, как
        # при отборе сида. Сами скипнутые треки исключены из выдачи, поэтому
        # per-track skip_count ниже для кандидатов почти всегда 0 и штраф
        # артисту до этого в score не доходил вовсе.
        affinity = artist_positive.get(effective_key, 0.0)
        if effective_key not in known_artist_keys:
            affinity -= artist_skip_penalty.get(effective_key, 0.0)
        score = score_track(
            track,
            user_id=current_user.id,
            artist_affinity=affinity,
            genres=genres,
            completion=completion[0] if completion else None,
            skip_count=row[2] if row else 0,
            disliked=bool(row[4]) if row else False,
            fatigued=track.id in fatigued_ids,
            fatigue_level=fatigue_by_track.get(track.id),
            novelty=is_novel_artist,
            source=getattr(track, "source", None),
            listener_count=getattr(track, "unique_listener_count", 0) or 0,
            # play_count внешнего кандидата — просмотры провайдера, а не наши
            # прослушивания: на локальной шкале (400) любой трек с 400+
            # просмотрами получал максимальную популярность.
            popularity_reference=(
                SERVICE_POPULARITY_REFERENCE if is_external else None
            ),
            content_bonus=content_bonus,
            context_bonus=context_bonus(track, context_profile),
            acoustic_profile=acoustic_profile,
            now=ranking_now,
        )
        # ``discovery_ratio`` is a soft prior only.  It nudges the common
        # ranking toward or away from new names, but never reserves positions
        # for either familiar or unfamiliar artists.
        score += (library_discovery - 0.2) * (
            1.8 if is_novel_artist else -0.2
        )
        score_by_track[track.id] = score
        return score

    if user_track_ids or has_explicit_preferences:
        # Вес артиста: лайк/повтор — плюс (затухающий со временем), скип —
        # минус. В сид идут только те, у кого итог положительный (banned-
        # артисты — с отрицательным — выпадают).
        # Ключ — нормализованное (lowercase/trim) имя: SoundCloud и YT Music
        # отдают одного и того же артиста в разном написании, точное сравнение
        # раньше считало их разными артистами и резало матчинг для SC-треков.

        # Положительный сигнал вкуса (лайк/плейлист/повторы) и штраф за скипы
        # считаем РАЗДЕЛЬНО — чтобы порог доверия применять к чистому плюсу.
        # Интенсивность учитывается симметрично лог-масштабом (иначе любимый,
        # но мемно-«пролистываемый» артист уходил в минус: play_count раньше
        # игнорировался, а скип вычитал полный skip_count). Веса как во flow.py:
        # лайк +3, ручной плейлист +4, импорт +3, прослушивание
        # 1+log1p(play_count), скип
        # −1.5·log1p(skip_count).
        artist_positive: dict = {}
        artist_skip_penalty: dict = {}
        # Сколько треков артиста юзер КУРИРОВАЛ (лайк/плейлист) — для
        # доверия по факту курирования, независимо от затухающих весов.
        artist_curated_count: dict = {}
        # Явные жанры добавляются ПОСЛЕ истории — с весом под её объём
        # (weighted_explicit_genres), иначе при длинной истории выбор в
        # настройках растворялся.
        genres = []
        weighted_titles = []  # (title, decay_weight) — для build_title_tag_profile
        # Курируемые артисты (собственные плейлисты и явный выбор) — strongest
        # signal. Их треки получают приоритет, даже если play_count низкий.
        priority_artist_keys: set = set()
        # Keep the near-like imported weight separate from catalogue trust:
        # one imported SoundCloud track should influence ranking, but should
        # not by itself make a possibly noisy uploader's entire catalogue
        # trusted. Any additional explicit/behavioural signal removes the
        # imported-only guard; three imported tracks pass via curated_count.
        imported_artist_keys: set = set()
        non_imported_artist_keys: set = set()
        # Сколько треков артиста лежит в собственных плейлистах — по этому
        # счётчику работает порог _PLAYLIST_ARTIST_MIN_TRACKS.
        playlist_artist_totals: Counter = Counter(
            artist_key(effective_track_artist_title(t)[0])
            for t, _added_at, _origin in playlisted
        )

        # Выбранные при регистрации артисты — такой же осознанный сигнал, как
        # лайк: сразу ограничиваем ими локальный каталог и даём им приоритет.
        for name in preferred_artists:
            key = artist_key(name)
            if not key:
                continue
            artist_positive[key] = artist_positive.get(key, 0) + _ARTIST_TRUST_THRESHOLD
            artist_curated_count[key] = max(artist_curated_count.get(key, 0), 1)
            priority_artist_keys.add(key)
            non_imported_artist_keys.add(key)
        # Лайки и треки из собственных плейлистов — сигнал курирования; плейлист
        # весомее лайков (юзер осознанно подбирал композиции). Затухание — медленное
        # кураторское (_curation_decay), НЕ 14-дневное поведенческое: иначе
        # плейлисты месячной давности почти не влияли на рекомендации.
        for t, added_at in liked:
            effective_artist, effective_title = effective_track_artist_title(t)
            key = artist_key(effective_artist)
            non_imported_artist_keys.add(key)
            artist_positive[key] = artist_positive.get(key, 0) + 3.0 * _curation_decay(added_at)
            artist_curated_count[key] = artist_curated_count.get(key, 0) + 1
            genre = t.genre or infer_genre_from_text(effective_title, effective_artist)
            if genre:
                genres.append(genre)
            weighted_titles.append((effective_title, 3.0 * _curation_decay(added_at)))
        for t, added_at, playlist_origin in playlisted:
            effective_artist, effective_title = effective_track_artist_title(t)
            key = artist_key(effective_artist)
            if str(playlist_origin or "manual").lower() == "manual":
                non_imported_artist_keys.add(key)
            else:
                imported_artist_keys.add(key)
            # Плейлист курирует АРТИСТА только с _PLAYLIST_ARTIST_MIN_TRACKS
            # треков: одиночное имя из импорта осознанным выбором не является.
            favorite = playlist_artist_totals[key] >= _PLAYLIST_ARTIST_MIN_TRACKS
            origin_weight = (
                4.0
                if str(playlist_origin or "manual").lower() == "manual"
                else _PLAYLIST_IMPORTED_WEIGHT
            )
            weight = (origin_weight if favorite else _PLAYLIST_WEAK_WEIGHT) * _curation_decay(added_at)
            artist_positive[key] = artist_positive.get(key, 0) + weight
            if favorite:
                artist_curated_count[key] = artist_curated_count.get(key, 0) + 1
                priority_artist_keys.add(key)
            genre = t.genre or infer_genre_from_text(effective_title, effective_artist)
            if genre:
                genres.append(genre)
            weighted_titles.append((effective_title, weight))
        for t, play_count, last_played in played:
            w = (1.0 + math.log1p(play_count or 1)) * _decay(last_played)
            # Доля дослушивания модулирует вес прослушиваний: стабильно
            # дослушиваемое — сильнее, стабильно бросаемое — слабее плюс
            # мягкий штраф артисту (даже без явных скипов).
            comp = completion_by_track.get(t.id)
            if comp is not None:
                avg_c, cnt = comp
                if avg_c >= _COMPLETION_HI:
                    w *= _COMPLETION_HI_BOOST
                elif avg_c <= _COMPLETION_LO:
                    w *= _COMPLETION_LO_DAMP
                    if cnt >= 2:
                        key = artist_key(effective_track_artist_title(t)[0])
                        artist_skip_penalty[key] = (
                            artist_skip_penalty.get(key, 0)
                            + _COMPLETION_LO_ARTIST_PENALTY * _decay(last_played)
                        )
            effective_artist, effective_title = effective_track_artist_title(t)
            key = artist_key(effective_artist)
            non_imported_artist_keys.add(key)
            artist_positive[key] = artist_positive.get(key, 0) + w
            genre = t.genre or infer_genre_from_text(effective_title, effective_artist)
            if genre:
                genres.append(genre)
            weighted_titles.append((effective_title, w))
        for _tid, artist, skip_count, last_skipped, disliked in skipped:
            key = artist_key(skipped_meta.get(_tid, (artist, ""))[0])
            # Явный дизлайк — осознанный отказ: штраф тяжелее случайного скипа
            # и не затухает со временем (см. _DISLIKE_ARTIST_PENALTY во flow.py).
            # Порог доверия по курированию (2+ лайка/плейлиста) он не отменяет:
            # один дизлайк у любимого артиста банит трек, а не весь каталог.
            penalty = (
                _DISLIKE_ARTIST_PENALTY
                if disliked
                else 1.5 * math.log1p(skip_count or 1) * _decay(last_skipped)
            )
            artist_skip_penalty[key] = artist_skip_penalty.get(key, 0) + penalty

        genres.extend(weighted_explicit_genres(preferred_genres, len(genres)))

        # Доверенный артист: положительный сигнал сам по себе уверенный
        # (>= порога), ЛИБО юзер курировал 2+ его трека (лайк/плейлист —
        # осознанные добавления в коллекцию, давность не важна) — тогда скипы
        # НЕ бьют по всему каталогу, работают только на уровне скипнутого
        # трека (он и так в exclude_ids). Ещё НЕ доверенный — скипы влияют
        # сильно: пускаем в сид, только если плюс перевешивает штраф за скипы.
        artist_keys = []
        for key, pos in artist_positive.items():
            imported_only = (
                key in imported_artist_keys and key not in non_imported_artist_keys
            )
            curated = artist_curated_count.get(key, 0) >= _CURATED_TRUST_COUNT
            confident_by_weight = not imported_only and (
                pos >= _ARTIST_TRUST_THRESHOLD
                or pos - artist_skip_penalty.get(key, 0) >= _NET_TRUST_MARGIN
            )
            if curated or confident_by_weight:
                artist_keys.append(key)
        known_artist_keys = set(artist_keys)

        # Артисты, по которым у юзера есть ЛЮБОЙ положительный сигнал. Шире
        # artist_keys выше: тот уже сужен порогом доверия и как скоуп вырезал бы
        # легитимные треки. Таблица tracks общая и владельца у трека нет, поэтому
        # без этого ограничения жанровые/теговые фильтры ниже выбирают из чужих
        # библиотек — юзер, импортировавший плейлист, начинал подмешиваться в
        # рекомендации всем остальным. Открытие НОВЫХ имён остаётся за
        # co-occurrence: это единственный путь, которому межюзерность нужна
        # по смыслу (см. app/cooccurrence.py).
        scope_artist_keys = set(artist_positive)

        # Единая проверка релевантности для ВСЕХ путей выдачи (основной пул,
        # co-occurrence-соседи, добор популярным). Раньше каждый путь фильтровал
        # по-своему, и постороннее протекало через тот, что чинили последним.
        _prefer_cyrillic = dominant_is_cyrillic(
            [
                f"{title} {artist}"
                for t, *_ in liked
                for artist, title in [effective_track_artist_title(t)]
            ]
            + [
                f"{title} {artist}"
                for t, *_ in playlisted
                for artist, title in [effective_track_artist_title(t)]
            ]
            + [
                f"{title} {artist}"
                for t, *_ in played
                for artist, title in [effective_track_artist_title(t)]
            ]
        )
        _keep_track_base = track_check(
            make_relevance_check(
                trusted_artist_keys=set(artist_keys),
                user_genres=set(genres),
                prefer_cyrillic=_prefer_cyrillic,
            )
        )
        keep_track = _keep_track_base
        # Для добора глобально популярным — строгий вариант: там кандидат не
        # связан со вкусом ничем, поэтому нужно положительное подтверждение.
        _keep_unrelated_base = track_check(
            make_relevance_check(
                trusted_artist_keys=set(artist_keys),
                user_genres=set(genres),
                prefer_cyrillic=_prefer_cyrillic,
                require_signal=True,
            )
        )
        keep_unrelated = _keep_unrelated_base

        # Кандидаты по вкусу; скипнутые треки исключаем целиком. Условия строим
        # только для непустых списков — у внешних треков жанра нет, и пустой
        # IN (NULL) и матчил бы ничего, и сыпал бы предупреждением SQLAlchemy.
        taste_filters = []
        if genres:
            taste_filters.append(
                func.lower(Track.genre).in_(
                    {str(genre).strip().lower() for genre in genres if genre}
                )
            )
            # Плюс грубый матчинг по ключевым словам в названии — у внешних
            # треков genre почти всегда пуст, но само название часто прямо
            # называет жанр ("... Phonk Remix", "... Trap"). Берём top-3 самых
            # частых жанров вкуса (явных + угаданных), чтобы не раздувать
            # запрос десятками OR-условий.
            kw_conditions = build_keyword_filters(
                Track.title, Counter(genres), explicit=preferred_genres
            )
            if kw_conditions:
                taste_filters.append(or_(*kw_conditions))
        title_tags = list(build_title_tag_profile(weighted_titles).keys())
        # Слова, которые пользователь сам "выбрал" тем, что регулярно слушает
        # треки с ними в названии. Одиночное неоднозначное слово ("гей") как
        # фильтр НЕ используется (тянет серьёзные/иностранные треки на ту же
        # тему) — build_tag_filters требует пару тегов и вернёт [] на одном.
        tag_conditions = build_tag_filters(Track.title, title_tags)
        if tag_conditions:
            taste_filters.append(or_(*tag_conditions))
        if artist_keys:
            taste_filters.append(
                or_(func.lower(Track.artist).in_(artist_keys), Track.source == "soundcloud")
            )

        # Привязка жанра/темы к артисту целиком: если хотя бы часть каталога
        # артиста в базе матчит нужные слова, подтягиваем ВСЕ его треки — не
        # только тот единственный, где слово буквально есть в названии (иначе
        # тестовое прослушивание нескольких "гей"-треков даёт в рекомендациях
        # только один совпавший по заголовку трек). Жанровые слова однозначны
        # — им хватает одного совпадения; теги вкуса (title_tags) могут быть
        # неоднозначным словом на тему ("гей") — там требуем пару тегов
        # разом, иначе один случайный серьёзный трек с тем же словом у
        # постороннего артиста тянет весь его чужой каталог.
        genreartist_keys = artists_matching_keywords(
            db,
            top_genre_keywords(Counter(genres), explicit=preferred_genres),
            restrict_artists=scope_artist_keys or None,
        )
        genreartist_keys |= artists_matching_keywords(
            db,
            title_tags,
            min_matches=2,
            restrict_artists=scope_artist_keys or None,
        )
        if genreartist_keys:
            taste_filters.append(
                or_(
                    func.lower(Track.artist).in_(genreartist_keys),
                    Track.source == "soundcloud",
                )
            )

        # Python-set — для фильтрации в памяти (exploration и т.п.); SQL-
        # исключение коллекции идёт подзапросом (см. _collection_exclude_select).
        # Усталость показов — сигнал ПОРЯДКА, а не исключения: «показан 4 раза и
        # не сыгран» ставит трек в конец очереди, но не выбрасывает его. Жёсткое
        # исключение выжигало пул у активных юзеров (у одного — 191 трек из 300
        # показанных), после чего выдача добивалась чем попало. Релевантный
        # повтор лучше нерелевантной новинки.
        exclude_ids = set(user_track_ids) | skipped_track_ids | collection_track_ids
        exclude_select = _collection_exclude_select(current_user.id)
        candidate_pool: dict[object, object] = {}
        if taste_filters:
            # Берём с запасом — после taste-фильтра и мягкой диверсификации
            # часть кандидатов опустится. Увеличиваем выборку, чтобы нишевые
            # артисты из плейлистов (play_count=1-6) не вытеснялись
            # глобально популярными треками из лайкнутого.
            q = db.query(Track).filter(or_(*taste_filters)).filter(
                ~Track.id.in_(exclude_select)
            )
            # Кандидат обязан быть от артиста с сигналом юзера (см.
            # scope_artist_keys). Скоуп пуст только при холодном старте — сужать
            # там не до чего.
            if scope_artist_keys:
                q = q.filter(
                    or_(
                        func.lower(Track.artist).in_(scope_artist_keys),
                        Track.source == "soundcloud",
                    )
                )
            # Окно берём СЛУЧАЙНО, а не топом по play_count: топ окна — это
            # всегда самые заигранные треки нескольких артистов, поэтому выдача
            # крутила одних и тех же, хотя вкусовых артистов в библиотеке сотни.
            # Никакая сортировка в Python остальных уже не достанет — их просто
            # нет в выборке.
            # Fetch a generous deterministic candidate window and rank it in
            # Python.  ORDER BY RANDOM() made the same query impossible to
            # replay; ORDER BY id LIMIT N froze the window on the oldest rows
            # (mostly foreign SoundCloud uploads let through by the SQL
            # prefilter).  _scoped_window checks the scope before the window
            # and rotates it by a stable per-user/per-day hash.
            window_context = f"{current_user.id}:{ranking_now.date().isoformat()}"
            window = max(limit * 100, 500)
            pool = _scoped_window(
                db,
                q,
                scope_keys=scope_artist_keys,
                window=window,
                context=window_context,
            )
            # Гарантируем, что треки доверенных артистов (из плейлистов)
            # попадают в пул, даже если их play_count низкий и они не
            # прошли в limit*8 по популярности. Иначе плейлисты с нишевыми
            # артистами (SoundCloud, малая база) систематически игнорируются.
            curated_in_pool = {t.id for t in pool}
            # Гарантируем треки курируемых артистов. SQL здесь только
            # предфильтр: lower() в SQLite не опускает кириллицу, а у
            # soundcloud-треков реальный артист живёт в названии — поэтому
            # авторитетная проверка ниже в Python через artist_key, и общий
            # `.in_` с 97+ ключами ничего не «теряет»: трек, прошедший бы
            # старый per-artist фильтр, проходит и этот (lower(artist)==pk
            # покрывается in_, soundcloud — тем же OR). Раньше на каждого
            # приоритетного артиста уходил отдельный запрос с неотиндек-
            # сируемым NOT IN поверх всей таблицы — десятки full-scan'ов
            # на один пересчёт рекомендаций.
            _played_liked_keys = {
                artist_key(effective_track_artist_title(t)[0]) for t, _ in liked
            }
            _played_liked_keys |= {
                artist_key(effective_track_artist_title(t)[0])
                for t, _, _ in played
            }
            _new_priority_keys = priority_artist_keys - _played_liked_keys
            if _new_priority_keys:
                # Порядок по play_count не нужен: ниже пул всё равно
                # перефильтровывается и ранжируется заново в Python. Без
                # _scoped_window запрос был без LIMIT и из-за OR по soundcloud
                # грузил ORM-объектами весь SoundCloud-каталог на каждый пересчёт.
                extra = _scoped_window(
                    db,
                    db.query(Track).filter(
                        or_(
                            func.lower(Track.artist).in_(_new_priority_keys),
                            Track.source == "soundcloud",
                        ),
                        ~Track.id.in_(exclude_select),
                    ),
                    scope_keys=_new_priority_keys,
                    window=window,
                    context=window_context + ":priority",
                )
                for t in extra:
                    if (
                        t.id not in curated_in_pool
                        and artist_key(effective_track_artist_title(t)[0]) in _new_priority_keys
                    ):
                        pool.append(t)
                        curated_in_pool.add(t.id)
            # Кураторские треки (из кастомных плейлистов) — strongest signal (+4.0).
            # Поднимаем их в пуле выше популярных, иначе нишевые артисты
            # из плейлистов (Sileo, KalloedBrood, play_count=1-6) систематически
            # задавливаются глобально популярными (AC/DC, Ace of Base, play_count=16).
            # «Уставшие» показы уходят в конец (не исключаются — см. exclude_ids).
            # Ротация артистов вкуса: взвешенно случайный порядок вместо
            # -play_count. По популярности первые слоты (после cap 2/артист)
            # доставались одной и той же горстке самых заигранных артистов при
            # каждом пересчёте — остальные артисты библиотеки не показывались.
            # Совпадение по слову в названии/теге само по себе не значит
            # "тот же дух" — трек мог попасть в выдачу по случайному слову в
            # заголовке, будучи из совсем другого жанра (плюс отсев иностранного
            # и, при одноязычной библиотеке, чужого языка). Артисты, которых
            # юзер реально слушает, проходят проверку сами по себе.
            pool = [
                t
                for t in pool
                if (
                    not scope_artist_keys
                    or artist_key(effective_track_artist_title(t)[0])
                    in scope_artist_keys
                )
                and keep_track(t)
            ]
            def _track_rank(t: Track) -> tuple:
                return (
                    -_candidate_score(t),
                    stable_jitter(current_user.id, t.id),
                    t.id,
                )

            for track in pool:
                candidate_pool[track.id] = track

        # Акустической ветки здесь больше нет — как и в волне (hybrid-v16):
        # она пускала любого артиста общего каталога с близким вектором, а
        # признаки есть только у закэшированного, то есть у прослушанного
        # ДРУГИМИ юзерами. По телеметрии волны новые артисты этой ветки —
        # good 0.9% / bad 88% против 6.4% / 56% у провайдерских.

        # Collaborative neighbours remain useful, but compete in the same
        # ranking as library candidates instead of consuming a
        # preallocated exploration slice.
        got_ids = set(candidate_pool)
        seeds = (liked_track_ids + played_track_ids + playlisted_track_ids)[:80]
        scored_neighbors = similar_track_ids(db, seeds, limit=300)
        # Абсолютный score co-occurrence зависит от того, сколько у юзера
        # сигналов, поэтому порог берём ОТНОСИТЕЛЬНО самого похожего соседа.
        # Хвост распределения — это треки, попавшие в матрицу через одного
        # случайного общего слушателя: у любителя русского рэпа именно оттуда
        # приходили Ace of Base и Men At Work (score 0.8 против 33 у топа).
        top_score = scored_neighbors[0][1] if scored_neighbors else 0.0
        neighbor_ids = [
            tid
            for tid, score in scored_neighbors
            if tid not in exclude_ids
            and tid not in got_ids
            and score >= top_score * _NEIGHBOR_SCORE_FLOOR
        ]
        neighbors: list = []
        if neighbor_ids:
            by_id = {
                t.id: t
                for t in db.query(Track).filter(Track.id.in_(neighbor_ids)).all()
            }
            # Co-occurrence на малой базе склеивает треки через одного общего
            # слушателя, поэтому «сосед» может быть из совсем другого жанра —
            # прогоняем соседей через ту же проверку вкуса, что и основной пул.
            ordered = [
                by_id[tid]
                for tid in neighbor_ids
                if tid in by_id and keep_track(by_id[tid])
            ]
            # «Уставшие» показы не исключаем, но ставим после свежих.
            ordered.sort(key=lambda t: 1 if t.id in fatigued_ids else 0)
            for track in ordered:
                if track.id not in candidate_pool:
                    candidate_pool[track.id] = track

        # Provider candidates are retrieved from the user's actual taste
        # seeds, so they are not subject to the local catalogue's artist scope.
        # They still use the same score and hard negative signals.
        for track in external_candidates:
            # Пул может прийти из кэша и быть старее последних лайков/скипов:
            # исключения применяются не только при его расчёте, но и здесь,
            # при сборке выдачи (см. _external_pool_cached).
            if (track.source, track.external_id) in excluded_external:
                continue
            track_key = flow_router._norm_key(
                *effective_track_artist_title(track)
            )
            if all(track_key) and track_key in excluded_track_keys:
                continue
            candidate_pool.setdefault(track.id, track)

        # Relevant popular tracks are only a fallback candidate source.  They
        # are ranked together with all personalized candidates, never appended
        # after a source quota has already consumed the page.
        # Также расширяем пул, если он сильно перекошен в сторону одного артиста.
        artist_counts = Counter(
            primary_artist_key(effective_track_artist_title(t)[0])
            for t in candidate_pool.values()
        )
        distinct_artists = len(artist_counts)
        top_artist_share = (
            max(artist_counts.values()) / len(candidate_pool)
            if candidate_pool
            else 0.0
        )
        needs_widening = (
            len(candidate_pool) < max(limit * 2, limit)
            or distinct_artists < min(5, limit)
            or top_artist_share > 0.5
        )
        if needs_widening:
            popular = _varied_popular(
                db,
                # В пуле есть внешние кандидаты со строковыми id
                # ("soundcloud:...", "ytmusic:...") — их нельзя подставлять в
                # Track.id.in_(): Postgres ронял запрос ошибкой "invalid input
                # syntax for type integer", эндпоинт отвечал 500, кэш не
                # писался и каждый заход на главную платил полный холодный путь.
                # Коллекция исключается подзапросом (exclude_select), в
                # литеральный IN идут только уже набранные кандидаты.
                {tid for tid in candidate_pool if uuid_or_none(tid) is not None},
                max(limit * 4, limit),
                exclude_select=exclude_select,
                keep=keep_unrelated,
                restrict_artists=scope_artist_keys or None,
                user_id=current_user.id,
            )
            for track in popular:
                candidate_pool.setdefault(track.id, track)

        # Мейнстрим-фильтр (app/mainstream.py): у артиста не из любимых — только
        # его хиты. hits_fetch — мост к event loop, как pool_fetch; без него
        # (прямой вызов из скрипта) фильтр не применяется.
        if hits_fetch is not None and mainstream.available():
            def _gate_artist(track) -> str:
                return primary_artist_key(effective_track_artist_title(track)[0])

            gate_items = list(candidate_pool.values())
            infos = hits_fetch(
                {
                    _gate_artist(t)
                    for t in gate_items
                    if _gate_artist(t) not in deep_catalog_keys
                }
            )
            kept, hit_by_item = mainstream.gate(
                gate_items,
                infos=infos,
                exempt=lambda t: _gate_artist(t) in deep_catalog_keys,
                artist_of=_gate_artist,
                title_of=lambda t: flow_router._norm_key(
                    *effective_track_artist_title(t)
                )[1],
                norm_title=lambda name: flow_router._norm_key("", name)[1],
                limit=limit,
                popularity=lambda t: getattr(t, "play_count", 0),
            )
            candidate_pool = {t.id: t for t in kept}
            hit_features.update(
                {t.id: {"hit": hit_by_item[id(t)]} for t in kept if id(t) in hit_by_item}
            )

        ranked_pool = [
            track
            for track in candidate_pool.values()
            if track.id not in exclude_ids
            and (uuid_or_none(track.id) is None or keep_track(track))
        ]
        # Скор одного кандидата ~0.2мс, а нужен он и сортировке, и rerank —
        # считаем один раз.
        pool_scores = {id(track): _candidate_score(track) for track in ranked_pool}
        ranked_pool.sort(
            key=lambda track: (
                -pool_scores[id(track)],
                stable_jitter(current_user.id, track.id),
                track.id,
            )
        )
        # Soft repeat penalties preserve a highly relevant repeat when the
        # catalog is sparse, while allowing an acoustically close new artist to
        # win when it is genuinely a better match.
        ranked_pool = soft_artist_rerank(
            ranked_pool,
            lambda track: pool_scores[id(track)],
            artist_of=lambda track: effective_track_artist_title(track)[0],
            limit=max(limit * 6, limit),
        )
        local_ranked_ids = [
            track.id
            for track in ranked_pool[: max(limit * 3, limit)]
            if uuid_or_none(track.id) is not None
        ]
        mmr_ranked = mmr(
            ranked_pool[: max(limit * 3, limit)],
            pair_scores(db, local_ranked_ids),
        )
        max_home_per_artist = max(2, math.ceil(limit / 5))
        home_used: dict = {}
        recommended_tracks, home_rest = take_capped(
            mmr_ranked,
            limit,
            max_per_artist=max_home_per_artist,
            artist_of=lambda track: effective_track_artist_title(track)[0],
            used=home_used,
        )
        if len(recommended_tracks) < limit:
            recommended_tracks.extend(
                take_overflow(
                    home_rest,
                    limit - len(recommended_tracks),
                    artist_of=lambda track: effective_track_artist_title(track)[0],
                    used=home_used,
                )
            )
        ens = get_ensemble()
        rec_v2_mode, rec_v2_bucket = rec_v2_assignment_for_user(
            current_user.id, getattr(current_user, "username", None)
        )
        if ens is not None and ranked_pool and rec_v2_mode in ("active", "shadow"):
            batch_pool = ranked_pool[:200]
            batch_inputs = [
                {
                    "track_id": track.id if uuid_or_none(track.id) is not None else None,
                    "source": getattr(track, "source", None),
                    "external_id": getattr(track, "external_id", None),
                    "artist": effective_track_artist_title(track)[0],
                    "title": effective_track_artist_title(track)[1],
                    "genre": getattr(track, "genre", None),
                    "duration": getattr(track, "duration", 0) or 0,
                    "features": hit_features.get(track.id) or {"origin": "local", "novel": False},
                }
                for track in batch_pool
            ]
            ens_hour = float(ranking_now.hour)
            ens_res = ens.score_candidates_batch(
                user_id=current_user.id,
                candidates=batch_inputs,
                surface="library",
                hour=ens_hour,
                db=db,
            )
            if ens_res is not None:
                ens_score_by_id = {
                    id(track): sc for track, sc in zip(batch_pool, ens_res.scores)
                }
                exp_by_id = {
                    id(track): (ua_c == 0 or it_c == 0)
                    for track, ua_c, it_c in zip(
                        batch_pool, ens_res.ua_prev_cnt, ens_res.item_prev_cnt
                    )
                }
                if rec_v2_mode == "active":
                    # Баллы в ens_res остаются в исходном порядке batch_pool.
                    ordered_pool = sorted(batch_pool, key=lambda track: -ens_score_by_id[id(track)])
                    recommended_tracks = diversity_rerank(
                        ordered_pool,
                        lambda track: ens_score_by_id[id(track)],
                        artist_of=lambda track: effective_track_artist_title(track)[0],
                        is_exploration=lambda track: exp_by_id.get(id(track), False),
                        min_artist_gap=5,
                        repeat_penalty=0.12,
                        exploration_every=4,
                        limit=limit,
                    )
                    for track, sc, cb_sc, nn_sc in zip(
                        batch_pool, ens_res.scores, ens_res.cb_scores, ens_res.nn_scores
                    ):
                        hit_features[track.id] = {
                            **(hit_features.get(track.id) or {}),
                            "rec_v2_mode": "active",
                            "rec_v2_bucket": rec_v2_bucket,
                            "rec_pipeline": PIPELINE_VERSION,
                            "retriever": RETRIEVER_VERSION,
                            "ranker": RANKER_VERSION,
                            "ensemble": round(float(sc), 4),
                            "cb_score": round(float(cb_sc), 4),
                            "nn_score": round(float(nn_sc), 4),
                        }
                else:
                    # Shadow-режим: сохраняем скоры THUNDER (DER) в hit_features для телеметрии, выдачу не меняем
                    for track, sc, cb_sc, nn_sc in zip(
                        batch_pool, ens_res.scores, ens_res.cb_scores, ens_res.nn_scores
                    ):
                        hit_features[track.id] = {
                            **(hit_features.get(track.id) or {}),
                            "rec_v2_mode": "shadow",
                            "rec_v2_bucket": rec_v2_bucket,
                            "rec_pipeline": PIPELINE_VERSION,
                            "retriever": RETRIEVER_VERSION,
                            "ranker": RANKER_VERSION,
                            "shadow_v2": {
                                "ensemble": round(float(sc), 4),
                                "cb_score": round(float(cb_sc), 4),
                                "nn_score": round(float(nn_sc), 4),
                            },
                        }
    else:
        # Пропущенный онбординг без коллекции/повторов: нейтральный старт.
        # Не сохраняем этот приор как вкус пользователя: первый собственный
        # выбор сразу включает обычную персонализацию в ветке выше.
        recommended_tracks = _neutral_start_candidates(
            db,
            exclude_ids=skipped_track_ids | fatigued_ids,
            limit=limit,
            user_id=current_user.id,
            excluded_artists=list(current_user.excluded_artists or []),
        )

    # min_gap=4: прежние 3 допускали A _ _ A _ _ A — формально «не подряд», а
    # на слух «опять он» (см. _MIN_ARTIST_GAP во flow.py).
    # Всегда preserve_order=True, чтобы порядок ранжирования сохранялся среди
    # допустимых артистов (иначе топ-трек вытеснялся детерминированным хешем).
    recommended_tracks = interleave_artists(
        recommended_tracks,
        artist_getter=lambda track: effective_track_artist_title(track)[0],
        min_gap=4,
        preserve_order=True,
    )[:limit]

    # Фиксируем показы (для сигнала «показан N раз — не сыгран»). Пока ответ
    # живёт в кэше, повторные отдачи того же списка показом не считаются —
    # это осознанно: юзер видел ОДНУ выдачу, а не пять.
    #
    # ОДИН multi-row upsert, а не по statement на трек: при limit=20 это было
    # 20 round-trip'ов к Postgres внутри GET-запроса, и каждый держал write-lock
    # по своей строке. На 10k активных юзеров разница — 200k statement'ов против
    # 10k. Дедуп по track_id обязателен: ON CONFLICT DO UPDATE не может дважды
    # обновить одну строку в одном statement ("cannot affect row a second time"),
    # а порядок выдачи (interleave_artists/добор соседями) дублей не исключает.
    # Keep the compact fatigue aggregate above, but also append a complete
    # delivery record for offline evaluation (position/source/score/version).
    for track in recommended_tracks:
        _candidate_score(track)
    record_delivery(
        db,
        user_id=current_user.id,
        items=recommended_tracks,
        surface="library",
        request_id=request_id,
        scores=score_by_track,
        features=hit_features or None,
        algorithm_version=ALGORITHM_VERSION,
    )

    # Get popular playlists — без selectinload(tracks): ответ встраивает только
    # метаданные плейлистов (название, обложка), а не все их треки. Полный
    # список треков плейлиста загружается при открытии PlaylistDetail.
    popular_playlists = _rank_public_playlists(
        db,
        current_user=current_user,
        preferred_genres=preferred_genres,
        preferred_artist_keys=known_artist_keys,
        limit=10,
    )

    track_payloads = []
    for position, track in enumerate(recommended_tracks):
        score = score_by_track.get(track.id)
        if score is None:
            score = _candidate_score(track)
        response_model = (
            TrackResponse
            if uuid_or_none(track.id) is not None
            else ExternalTrackResponse
        )
        payload = response_model.model_validate(track).model_copy(
            update={
                "recommendation_id": request_id,
                "recommendation_surface": "library",
                "recommendation_position": position,
                "recommendation_score": score,
                "recommendation_model_version": ALGORITHM_VERSION,
            }
        )
        track_payloads.append(payload)

    response = RecommendationResponse(
        tracks=track_payloads,
        playlists=[PlaylistResponse.model_validate(p) for p in popular_playlists]
    )
    # The endpoint is intentionally cacheable, but callers can associate
    # subsequent feedback with the exact non-cached generation.
    # Деградировавший ответ (внешний пул ещё греется) кэшируем лишь на время
    # ожидания пула — тощая выдача не должна закрепиться на полные _RECS_TTL.
    store_recommendations(
        current_user.id,
        cache_key,
        response.model_dump(mode="json"),
        expire=_DEGRADED_TTL if external_degraded else _RECS_TTL,
    )
    db.commit()
    remember_delivery(cache_key, request_id)
    return response


# Single-flight холодного расчёта: несколько одновременных запросов одного
# юзера с одним ключом выдачи (две вкладки, PWA + десктоп, ретрай после 499)
# раньше считали одну и ту же выдачу параллельно, по ~1 с CPU каждый. Теперь
# первый считает, остальные ждут его лок и берут результат из кэша (и тот же
# request_id через claim_delivery). Лок на воркер: между воркерами дубли
# остаются, но их не больше числа воркеров, а не числа запросов.
_SINGLE_FLIGHT_WAIT = float(os.getenv("RECS_SINGLE_FLIGHT_WAIT", "15"))
_compute_locks: dict[str, list] = {}


@contextlib.asynccontextmanager
async def _single_flight(key: str):
    """Один расчёт на ключ на воркер. По таймауту ожидания считаем сами."""
    entry = _compute_locks.get(key)
    if entry is None:
        entry = _compute_locks[key] = [asyncio.Lock(), 0]
    entry[1] += 1
    held = False
    try:
        try:
            await asyncio.wait_for(entry[0].acquire(), _SINGLE_FLIGHT_WAIT)
            held = True
        except asyncio.TimeoutError:
            logger.warning("recs single-flight wait timed out: %s", key)
        yield
    finally:
        if held:
            entry[0].release()
        entry[1] -= 1
        if entry[1] == 0 and _compute_locks.get(key) is entry:
            del _compute_locks[key]


@router.get("/", response_model=RecommendationResponse)
@censorship.overrides_in_response("tracks")
async def get_recommendations(
    request: Request,
    limit: int = Query(20, ge=1, le=_MAX_TRACK_LIMIT),
    hour: Optional[int] = Query(None, ge=0, le=23),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    # Тонкая async-обёртка: тело (синхронный SQLAlchemy) уходит в тредпул,
    # чтобы не блокировать event loop, а внешний пул дёргается через мост на
    # основной loop (см. _compute_recommendations).
    request_id = new_request_id()
    ranking_now = datetime.now(timezone.utc)
    bucket = _hour_bucket(hour)
    cache_key = recommendation_cache_key(current_user.id, limit, bucket)
    loop = asyncio.get_running_loop()

    def pool_fetch(**pool_kwargs):
        future = asyncio.run_coroutine_threadsafe(
            _external_pool_cached(request, **pool_kwargs),
            loop,
        )
        return future.result()

    def hits_fetch(artists):
        future = asyncio.run_coroutine_threadsafe(
            mainstream.artist_hits(artists, timeout=_MAINSTREAM_WAIT),
            loop,
        )
        return future.result()

    async with _single_flight(cache_key):
        return await loop.run_in_executor(
            _COMPUTE_EXECUTOR,
            partial(
                _compute_recommendations,
                request,
                current_user,
                db,
                limit=limit,
                request_id=request_id,
                ranking_now=ranking_now,
                bucket=bucket,
                cache_key=cache_key,
                pool_fetch=pool_fetch,
                hits_fetch=hits_fetch,
            ),
        )


@router.post("/events", status_code=204)
def record_recommendation_event(
    payload: RecommendationEventPayload,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Record feedback for a local or external recommendation item.

    External items are accepted without materialisation.  Known local items
    are linked opportunistically; malformed/unknown ids do not make telemetry
    fail the playback UI.
    """
    if payload.event_type not in ALLOWED_EVENT_TYPES:
        raise HTTPException(status_code=422, detail="Unsupported recommendation event")

    track_id = payload.track_id
    if track_id is not None:
        known = db.query(Track.id).filter(Track.id == track_id).scalar()
        if known is None:
            track_id = None
    if track_id is None and payload.source and payload.external_id:
        track_id = db.query(Track.id).filter(
            Track.source == payload.source,
            Track.external_id == payload.external_id,
        ).scalar()
    if payload.event_type == "impression":
        recorded = record_impression(
            db,
            user_id=current_user.id,
            request_id=payload.request_id,
            track_id=track_id,
            source=payload.source,
            external_id=payload.external_id,
            position=payload.position,
        )
        # A browser observer/player effect may fire more than once.  The
        # delivery update is the idempotency gate, so duplicate confirmations
        # must not inflate the immutable event stream either.
        if not recorded:
            db.rollback()
            return None
    record_event(
        db,
        user_id=current_user.id,
        event_type=payload.event_type,
        track_id=track_id,
        source=payload.source,
        external_id=payload.external_id,
        title=payload.title,
        artist=payload.artist,
        value=payload.value,
        surface=payload.surface,
        position=payload.position,
        request_id=payload.request_id,
        client_hour=payload.client_hour,
        metadata=payload.metadata,
        # The client may report an older build, but it must not be able to
        # rewrite the server's attribution label.  The delivery row and every
        # feedback event use the scorer that actually produced the response.
        algorithm_version=ALGORITHM_VERSION,
    )
    db.commit()
    try:
        delivery_features = lookup_delivery_features(
            db,
            user_id=current_user.id,
            request_id=payload.request_id,
            surface=payload.surface,
            position=payload.position,
            track_id=track_id,
            source=payload.source,
            external_id=payload.external_id,
        )
        meta_dict = payload.metadata if isinstance(payload.metadata, dict) else {}
        record_feedback_event(
            user_id=current_user.id,
            event_type=payload.event_type,
            value=payload.value,
            track_id=track_id,
            source=payload.source,
            external_id=payload.external_id,
            artist=payload.artist,
            title=payload.title,
            origin=(delivery_features or {}).get("origin") or meta_dict.get("origin"),
            script=(delivery_features or {}).get("script"),
            protected_artist=bool((delivery_features or {}).get("protected_artist")) if delivery_features else None,
            request_id=payload.request_id,
            db=db,
        )
    except Exception:  # noqa: BLE001 — телеметрия счётчиков не должна ронять ответ
        logger.debug("rec_stats write-path failed user=%s", current_user.id, exc_info=True)
    if payload.event_type != "impression":
        invalidate_recommendation_cache(current_user.id)
    if payload.event_type in ("skip", "dislike"):
        mark_negative_signal(current_user.id)
    if payload.event_type == "skip":
        # Тот же трек, что и в /tracks/{id}/skip, — та же идентичность.
        if track_id is not None:
            identity = f"local:{track_id}"
        elif payload.source and payload.external_id:
            identity = f"{payload.source}:{payload.external_id}"
        else:
            identity = None
        mark_flow_signal(current_user.id, "skip", identity)
    elif payload.event_type in ("like", "unlike", "dislike", "undislike"):
        mark_flow_signal(current_user.id, "explicit")
    return None


@router.get("/metrics")
def get_recommendation_metrics(
    days: int = Query(30, ge=1, le=365),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Return recommendation funnel metrics for the current user."""
    return user_metrics(db, current_user.id, days=days)


@router.get("/admin/model-metrics")
def get_admin_model_metrics(
    days: int = Query(7, ge=1, le=90),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db),
):
    """Return loaded recommendation model metadata and online flow metrics for admins."""
    return admin_model_metrics(db, days=days)


@router.get("/tracks", response_model=List[TrackResponse | ExternalTrackResponse])
async def get_recommended_tracks(
    request: Request,
    limit: int = Query(20, ge=1, le=_MAX_TRACK_LIMIT),
    hour: Optional[int] = Query(None, ge=0, le=23),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    recommendations = await get_recommendations(
        request=request,
        limit=limit,
        hour=hour,
        current_user=current_user,
        db=db,
    )
    return recommendations.tracks


@router.get("/playlists", response_model=List[PlaylistResponse])
def get_recommended_playlists(
    limit: int = Query(10, ge=1, le=_MAX_PLAYLIST_LIMIT),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    # Раньше эндпоинт гонял полный расчёт треков (с limit плейлистов в ключе
    # кэша) и писал строки выдачи для треков, которых никто не видел. Для
    # ранжирования плейлистов нужен только набор артистов вкуса.
    return [
        PlaylistResponse.model_validate(playlist)
        for playlist in _rank_public_playlists(
            db,
            current_user=current_user,
            preferred_genres=list(current_user.preferred_genres or []),
            preferred_artist_keys=_playlist_taste_artist_keys(db, current_user),
            limit=limit,
        )
    ]
