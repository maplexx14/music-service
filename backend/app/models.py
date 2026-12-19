from sqlalchemy import Column, Integer, String, Uuid, ForeignKey, DateTime, Boolean, Table, Text, Float, JSON, Index, select, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship, column_property
from sqlalchemy.sql import func
from app.database import Base
from app.identifiers import new_uuid

# Association table for many-to-many relationship between playlists and tracks
playlist_tracks = Table(
    'playlist_tracks',
    Base.metadata,
    Column('playlist_id', Uuid(as_uuid=False), ForeignKey('playlists.id'), primary_key=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id'), primary_key=True),
    Column('position', Integer, default=0),
    Column('added_at', DateTime(timezone=True), server_default=func.now())
)

# Association table for user liked tracks
user_liked_tracks = Table(
    'user_liked_tracks',
    Base.metadata,
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id'), primary_key=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id'), primary_key=True),
    Column('liked_at', DateTime(timezone=True), server_default=func.now())
)

# Association table for user track plays (for recommendations)
user_track_plays = Table(
    'user_track_plays',
    Base.metadata,
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id'), primary_key=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id'), primary_key=True),
    Column('play_count', Integer, default=1),
    Column('last_played', DateTime(timezone=True), server_default=func.now())
)

# Скипы (прослушано <25% и переключил) — негативный сигнал для рекомендаций.
# disliked — явный дизлайк («не нравится» в плеере): тот же негативный сигнал,
# но осознанный и постоянный, поэтому штраф артисту сильнее и без затухания
# (см. flow.py/_taste_profile и recommendations.py). Отдельная таблица не
# нужна: исключение самого трека из выдачи уже работает по наличию строки.
user_track_skips = Table(
    'user_track_skips',
    Base.metadata,
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id'), primary_key=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id'), primary_key=True),
    Column('skip_count', Integer, default=1),
    Column('last_skipped', DateTime(timezone=True), server_default=func.now()),
    Column('disliked', Boolean, nullable=False, server_default='false', default=False),
)


# Лог СОБЫТИЙ прослушивания (в отличие от агрегата user_track_plays):
# каждое событие хранит финальную долю дослушивания (completion 0..1) и
# локальный час клиента. Питает сигналы «дослушал/бросил» и контекст
# времени суток в рекомендациях. Пишется эндпоинтом POST /tracks/{id}/listen.
user_play_events = Table(
    'user_play_events',
    Base.metadata,
    Column('id', Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True),
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id', ondelete='CASCADE'), nullable=False),
    Column('played_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
    Column('completion', Float, nullable=True),
    Column('client_hour', Integer, nullable=True),
)

# Диагностика действий плеера, отдельно от прослушиваний и сигналов вкуса.
# play_click пишется ДО загрузки аудио, в том числе при неудачном запуске.
playback_events = Table(
    'playback_events',
    Base.metadata,
    Column('id', Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True),
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
    Column('event_type', String(32), nullable=False),
    Column('occurred_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
    Column('metadata', JSON, nullable=False),
    Index('ix_playback_events_user_time', 'user_id', 'occurred_at'),
)

# Показы трека в рекомендациях. Трек, показанный несколько раз и ни разу не
# сыгранный, — негативный сигнал: выдача не должна «залипать» на нём до
# бесконечности. Строка удаляется при реальном прослушивании (см. /play).
rec_impressions = Table(
    'rec_impressions',
    Base.metadata,
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id', ondelete='CASCADE'), primary_key=True),
    Column('shown_count', Integer, nullable=False, default=1),
    Column('last_shown', DateTime(timezone=True), server_default=func.now(), nullable=False),
)

# Immutable delivery log.  ``rec_impressions`` remains the compact fatigue
# aggregate; this table preserves position/source/algorithm for evaluation.
recommendation_impressions = Table(
    'recommendation_impressions',
    Base.metadata,
    Column('id', Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True),
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id', ondelete='SET NULL'), nullable=True, index=True),
    Column('source', String, nullable=True),
    Column('external_id', String, nullable=True),
    Column('title', String, nullable=True),
    Column('artist', String, nullable=True),
    Column('surface', String, nullable=False, server_default='library'),
    Column('position', Integer, nullable=False),
    Column('score', Float, nullable=True),
    Column('algorithm_version', String, nullable=False, server_default='hybrid-v4'),
    Column('request_id', String, nullable=True, index=True),
    Column('session_id', String, nullable=True, index=True),
    Column('shown_at', DateTime(timezone=True), server_default=func.now(), nullable=False, index=True),
    Column('visible', Boolean, nullable=False, server_default='false', default=False),
    # Происхождение кандидата, новизна артиста и компоненты score на момент
    # отдачи — для офлайн-анализа точности (см. scripts/recommendation_report.py).
    Column('features', JSON, nullable=True),
)

# Feedback for both local and not-yet-materialized provider tracks.  Keeping
# the provider identity here prevents a fast skip from disappearing before the
# player has had time to import the item into ``tracks``.
recommendation_events = Table(
    'recommendation_events',
    Base.metadata,
    Column('id', Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True),
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id', ondelete='SET NULL'), nullable=True, index=True),
    Column('source', String, nullable=True),
    Column('external_id', String, nullable=True),
    Column('title', String, nullable=True),
    Column('artist', String, nullable=True),
    Column('event_type', String, nullable=False, index=True),
    Column('value', Float, nullable=True),
    Column('surface', String, nullable=True),
    Column('position', Integer, nullable=True),
    Column('algorithm_version', String, nullable=False, server_default='hybrid-v4'),
    Column('request_id', String, nullable=True, index=True),
    Column('client_hour', Integer, nullable=True),
    Column('metadata', JSON, nullable=True),
    Column('occurred_at', DateTime(timezone=True), server_default=func.now(), nullable=False, index=True),
)

# Предрассчитанная item-item похожесть (co-occurrence по сигналам всех
# юзеров) — пересчитывается фоновой задачей (см. app/cooccurrence.py).
track_cooccurrence = Table(
    'track_cooccurrence',
    Base.metadata,
    Column('track_id', Uuid(as_uuid=False), ForeignKey('tracks.id', ondelete='CASCADE'), primary_key=True),
    Column('other_track_id', Uuid(as_uuid=False), ForeignKey('tracks.id', ondelete='CASCADE'), primary_key=True),
    Column('score', Float, nullable=False),
    Column('common_users', Integer, nullable=False, server_default='0'),
    Column('updated_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
)


# Устройства, с которых юзер уже проходил вход со вторым фактором.
# Вход с НЕЗНАКОМОГО устройства требует подтверждения кодом даже у тех, кто
# 2FA не включал (см. routers/auth.py login): украденного пароля одного мало.
# Храним хэш токена, а не сам токен: дамп БД не должен давать готовый ключ,
# которым чужое устройство притворится знакомым.
# Агрегированные онлайн-счётчики треков и профилей пользователей для ансамбля
# рекомендаций (Этап 1: rec:item_stats и rec:user:{id} с периодическим сбросом в БД).
rec_item_stats = Table(
    'rec_item_stats',
    Base.metadata,
    Column('item_key', Text, primary_key=True),
    Column('cnt', Integer, nullable=False, default=0, server_default='0'),
    Column('pos_sum', Float, nullable=False, default=0.0, server_default='0'),
    Column('updated_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
)

rec_user_profile = Table(
    'rec_user_profile',
    Base.metadata,
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), primary_key=True),
    Column('data', JSON().with_variant(JSONB(), 'postgresql'), nullable=False, default=dict, server_default='{}'),
    Column('updated_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
)

# 64-мерные L2-нормированные эмбеддинги треков для Two-Tower отбора кандидатов (Этап 3).
# В PostgreSQL миграция 0046 создаёт колонку emb типа vector(64) с индексом HNSW (vector_cosine_ops);
# в SQLite-тестах хранится текстовое представление вектора '[0.1,0.2,...]'.
track_embeddings = Table(
    'track_embeddings',
    Base.metadata,
    Column('item_key', Text, primary_key=True),
    Column('emb', Text, nullable=False),
    Column('updated_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
)


user_trusted_devices = Table(
    'user_trusted_devices',
    Base.metadata,
    Column('id', Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True),
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
    Column('token_hash', String, nullable=False, unique=True, index=True),
    # Человекочитаемая подпись для списка устройств в настройках: из User-Agent.
    Column('label', String, nullable=True),
    Column('created_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
    # Обновляется при каждом входе с этого устройства: по нему видно заброшенные.
    Column('last_seen_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
)


# Подписки Web Push (PushManager.subscribe в браузере/PWA). endpoint — URL
# push-сервиса браузера, уникален на устройство; p256dh/auth — ключи, которыми
# шифруется содержимое уведомления. Протухшие (404/410 от push-сервиса)
# удаляются при отправке, см. app/push.py.
push_subscriptions = Table(
    'push_subscriptions',
    Base.metadata,
    Column('id', Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True),
    Column('user_id', Uuid(as_uuid=False), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
    Column('endpoint', Text, nullable=False, unique=True),
    Column('p256dh', String(256), nullable=False),
    Column('auth', String(64), nullable=False),
    Column('user_agent', String(512), nullable=True),
    Column('created_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
    Column('last_success_at', DateTime(timezone=True), nullable=True),
)

# Секреты, которые сервис создаёт сам и обязан хранить надёжно, — сейчас ключ
# VAPID: смени его, и все подписки на пуши молча перестанут работать. Redis
# для этого не годится (кэш, может потеряться), env — лишний ручной шаг.
app_secrets = Table(
    'app_secrets',
    Base.metadata,
    Column('name', String(64), primary_key=True),
    Column('value', Text, nullable=False),
    Column('created_at', DateTime(timezone=True), server_default=func.now(), nullable=False),
)


class User(Base):
    __tablename__ = "users"

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)
    banner_url = Column(String, nullable=True)
    bio = Column(Text, nullable=True)
    profile_accent = Column(String(7), nullable=False, default="#ff2d55", server_default="#ff2d55")
    profile_show_likes = Column(Boolean, nullable=False, default=True, server_default="true")
    profile_show_playlists = Column(Boolean, nullable=False, default=True, server_default="true")
    profile_widgets = Column(JSON, nullable=False, default=list, server_default="[]")
    is_active = Column(Boolean, default=True)
    # Почта подтверждена переходом по ссылке из письма. До подтверждения вход
    # запрещён (см. routers/auth.py login), поэтому у СУЩЕСТВУЮЩИХ юзеров
    # миграция 0011 проставляет true — иначе релиз запер бы всех снаружи.
    email_verified = Column(Boolean, default=False, nullable=False, server_default="false")
    is_admin = Column(Boolean, default=False, nullable=False, server_default="false")
    # Двухфакторка по почте: 6-значный код письмом. Единственный фактор:
    # приложение-аутентификатор (TOTP) убрано, см. миграцию 0028.
    # Сам код в БД не хранится — он расходник и живёт в Redis (см. email_2fa.py).
    email_2fa_enabled = Column(Boolean, default=False, nullable=False, server_default="false")
    # Завершение или пропуск онбординга — на аккаунт, а не на браузер.
    onboarding_completed = Column(Boolean, default=False, nullable=False, server_default="false")
    player_setup_completed = Column(Boolean, default=False, nullable=False, server_default="false")
    player_unboxing_seen = Column(Boolean, default=False, nullable=False, server_default="false")
    profile_setup_seen = Column(Boolean, default=False, nullable=False, server_default="false")
    # Явные музыкальные предпочтения, выбранные при онбординге/в настройках.
    # Списки строк: ключи жанров (из GENRE_KEYWORDS) и имена артистов.
    preferred_genres = Column(JSON, nullable=False, default=list, server_default="[]")
    preferred_artists = Column(JSON, nullable=False, default=list, server_default="[]")
    # Подсказки «Определено по вашим прослушиваниям», скрытые крестиком. Только
    # скрывают подсказку (/users/me/taste) — волну и рекомендации не трогают:
    # артист из лайков и истории играет как прежде.
    excluded_artists = Column(JSON, nullable=False, default=list, server_default="[]")
    # Мягкий prior на открытие новых артистов. Он меняет общий score, но не
    # резервирует позиции и не отбрасывает релевантный контент по имени автора.
    # Семантику читают оба движка через app/discovery.py.
    discovery_ratio = Column(
        Float, nullable=False, default=0.2, server_default="0.2"
    )
    # Тонкая настройка волны: {liked, depth, variety, recent} в [0, 1], пустой
    # объект и пропущенный ключ — середина, то есть прежнее поведение (см.
    # app/flow_tuning.py).
    flow_tuning = Column(JSON, nullable=False, default=dict, server_default="{}")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # Последний аутентифицированный запрос — «последний онлайн» для админки.
    # Пишется с троттлингом (см. dependencies.get_current_user), чтобы не
    # делать UPDATE на каждый запрос; живой маркер онлайна остаётся в Redis
    # (users:online:<id>). NULL — юзер не заходил после появления колонки.
    last_seen = Column(DateTime(timezone=True), nullable=True, index=True)
    # User-Agent запроса, обновившего last_seen, — «с какого устройства
    # заходил последний раз» в админке. Пишется вместе с last_seen.
    last_user_agent = Column(String(512), nullable=True)
    # Какие пуши слать (app/push.py): о новых релизах и напоминания про волну.
    # На юзера, а не на устройство: выключил на телефоне — молчит везде.
    push_releases = Column(Boolean, nullable=False, default=True, server_default="true")
    push_reminders = Column(Boolean, nullable=False, default=True, server_default="true")

    # Relationships
    playlists = relationship("Playlist", back_populates="owner", cascade="all, delete-orphan")
    liked_tracks = relationship("Track", secondary=user_liked_tracks, back_populates="liked_by_users")
    track_plays = relationship("Track", secondary=user_track_plays, back_populates="played_by_users")


class Track(Base):
    __tablename__ = "tracks"

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True, index=True)
    title = Column(String, nullable=False, index=True)
    artist = Column(String, nullable=False, index=True)
    album = Column(String, nullable=True)
    duration = Column(Integer, nullable=False)  # Duration in seconds
    file_path = Column(String, nullable=True)  # null для внешних (ytmusic/soulseek)
    file_size = Column(Integer, nullable=True)  # размер файла в байтах (для быстрого stat)
    cover_url = Column(String, nullable=True)
    # Источник трека: 'local' | 'ytmusic' | 'soulseek' | ...
    source = Column(String, nullable=False, default="local", server_default="local", index=True)
    external_id = Column(String, nullable=True, index=True)  # id у провайдера
    stream_url = Column(String, nullable=True)  # прокси-URL провайдера для проигрывания
    genre = Column(String, nullable=True, index=True)
    release_date = Column(DateTime(timezone=True), nullable=True)
    play_count = Column(Integer, default=0, index=True)
    # Number of distinct users who have played the track at least once.
    # ``play_count`` is retained for ranking recency/volume and old databases.
    unique_listener_count = Column(Integer, nullable=False, default=0, server_default="0", index=True)
    # Versioned content profile produced from the local audio file.  External
    # provider rows normally remain NULL until they are archived locally.
    acoustic_features = Column(JSON, nullable=True)
    acoustic_analyzed_at = Column(DateTime(timezone=True), nullable=True)
    acoustic_analyzer_version = Column(String(32), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    playlists = relationship("Playlist", secondary=playlist_tracks, back_populates="tracks")
    liked_by_users = relationship("User", secondary=user_liked_tracks, back_populates="liked_tracks")
    played_by_users = relationship("User", secondary=user_track_plays, back_populates="track_plays")

# Flow/рекомендации ищут треки по lower(artist) = ANY(список вкуса): без
# индекса это Seq Scan с lower() на каждой строке (~20 мс на запрос при 9 тыс.
# треков, растёт линейно; см. миграцию 0029).
Index("ix_tracks_lower_artist", func.lower(Track.artist))


class Playlist(Base):
    __tablename__ = "playlists"

    # "Понравившиеся" — ровно один на пользователя. Без этого индекса
    # get_or_create ловил гонку двух одновременных лайков и заводил второй
    # плейлист, а читатели падали с MultipleResultsFound (см. миграцию 0021).
    __table_args__ = (
        Index(
            "uq_playlists_owner_liked",
            "owner_id",
            unique=True,
            postgresql_where=text("is_liked IS TRUE"),
            sqlite_where=text("is_liked IS TRUE"),
        ),
    )

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    cover_url = Column(String, nullable=True)
    is_public = Column(Boolean, default=True, index=True)
    is_liked = Column(Boolean, default=False, nullable=False, server_default="false", index=True)
    # ``manual`` is a playlist explicitly curated in this service; ``imported``
    # is a source collection brought in from another provider.  Keeping this
    # semantic separate from description prevents imported tracks becoming fake
    # play history and lets ranking apply a deliberately smaller signal.
    origin = Column(String(16), nullable=False, default="manual", server_default="manual", index=True)
    owner_id = Column(Uuid(as_uuid=False), ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Число треков одним скалярным подзапросом в том же SELECT — списковые
    # эндпоинты отдают счётчик, не загружая сами треки (см. PlaylistSummaryResponse).
    track_count = column_property(
        select(func.count(playlist_tracks.c.track_id))
        .where(playlist_tracks.c.playlist_id == id)
        .correlate_except(playlist_tracks)
        .scalar_subquery()
    )

    # Relationships
    owner = relationship("User", back_populates="playlists")
    tracks = relationship("Track", secondary=playlist_tracks, back_populates="playlists", order_by="playlist_tracks.c.position")


class CensorOverride(Base):
    """Зацензуренный трек каталога → его оригинал на SoundCloud.

    По закону РФ о «пропаганде» (наркотики и т.п.) дистрибьюторы заменили
    релизы части треков цензурными версиями: запиканный звук, иногда и
    название («В этой оу е» вместо «В этой траве»). Explicit-флаг это не
    ловит, метаданные тоже — поэтому привязку подтверждает админ, а сервис
    лишь предлагает кандидатов (status=suggested, см. app/censorship.py).
    Сервис работает не в РФ, так что для подтверждённых треков звук берётся
    из оригинала, а в выдаче показывается его название.
    """
    __tablename__ = "censor_overrides"
    __table_args__ = (
        Index("uq_censor_overrides_source_external", "source", "external_id", unique=True),
    )

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True)
    # Цензурная версия: источник каталога (пока только ytmusic) и её id там.
    source = Column(String(16), nullable=False, default="ytmusic", server_default="ytmusic")
    external_id = Column(String, nullable=False)
    censored_title = Column(String, nullable=False)
    censored_artist = Column(String, nullable=False)
    # Нормализованный ключ «артист|название» цензурной версии: та же запись
    # встречается в каталоге под другими id (сингл и альбом).
    censored_key = Column(String, nullable=False, index=True)
    # Оригинал на SoundCloud.
    original_id = Column(String, nullable=False)
    original_permalink = Column(String, nullable=False)
    original_title = Column(String, nullable=False)
    original_artist = Column(String, nullable=False)
    original_duration = Column(Integer, nullable=False, default=0)
    original_cover_url = Column(String, nullable=True)
    # confirmed — действует; suggested — ждёт решения админа; rejected —
    # отклонено (не предлагать эту пару снова).
    status = Column(String(16), nullable=False, default="suggested", server_default="suggested", index=True)
    score = Column(Float, nullable=True)
    # Результат сравнения звука (app/audio_compare.Comparison.as_dict): где и
    # насколько цензурная версия расходится с оригиналом. NULL — привязка без
    # сравнения (вручную или по метаданным).
    evidence = Column(JSON, nullable=True)
    created_by = Column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class UserPlayerState(Base):
    """Последнее состояние плеера юзера: трек, очередь, позиция, режимы.

    Клиент (frontend/src/services/playerPersist.js) держит ту же запись в
    localStorage, а сюда шлёт копию — чтобы на другом устройстве или после
    очистки данных браузера плеер открывался там же. Содержимое — снимок
    клиента как есть: сервер его не разбирает, только хранит последний.
    """
    __tablename__ = "user_player_states"

    user_id = Column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    state = Column(JSON, nullable=False)
    # Время снимка по часам клиента (мс) — им клиент сравнивает серверную
    # запись со своей локальной и берёт свежую.
    saved_at = Column(Float, nullable=False, default=0)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class DeveloperMessage(Base):
    """Сообщение разработчику из настроек («Связь с разработчиком»).

    Читает админ в админке. Вместе с текстом клиент шлёт контекст — версию
    сборки, устройство, экран: без них «не играет музыка» не разобрать.
    """
    __tablename__ = "developer_messages"

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True)
    user_id = Column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    message = Column(Text, nullable=False)
    context = Column(JSON, nullable=True)
    is_read = Column(Boolean, nullable=False, default=False, server_default="false")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    user = relationship("User")


class DeveloperMessageReply(Base):
    __tablename__ = "developer_message_replies"

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True)
    message_id = Column(Uuid(as_uuid=False), ForeignKey("developer_messages.id", ondelete="CASCADE"), nullable=False, index=True)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, nullable=False, default=False, server_default="false")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    parent = relationship("DeveloperMessage", backref="replies")


class ServiceRating(Base):
    """Оценка довольства сервисом из настроек («Оценить сервис»).

    Одна строка на юзера: повторная оценка заменяет прежнюю, чтобы среднее
    в админке отражало текущее мнение, а не то, как часто кто-то жмёт звёзды.
    """
    __tablename__ = "service_ratings"

    id = Column(Uuid(as_uuid=False), default=new_uuid, server_default=func.gen_random_uuid(), primary_key=True)
    user_id = Column(Uuid(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    score = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), index=True)

    user = relationship("User")
