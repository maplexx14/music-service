"""Ограничение повторов одного артиста в выдаче.

Кандидаты в рекомендациях/волне обычно сортируются по play_count — из-за
этого несколько самых заигранных артистов вкуса перебивают всех остальных
и раз за разом занимают большую часть выдачи. cap_per_artist сохраняет
порядок (важные/популярные треки остаются впереди), но не даёт одному
артисту занять больше max_per_artist мест.

Здесь же ``spread_into`` — про позиции, а не про артистов: часть выдачи бывает
отобрана КВОТОЙ (например, квота лайков в потоке), и такая часть приходит
блоком, потому что набрана до того, как определён порядок. Её нужно разнести по
всей выдаче, не сломав уже сделанный разнос по артистам.
"""
import heapq
import re
from collections import Counter
from typing import Callable, Iterable, List, Optional, Tuple, TypeVar

from app.artist_utils import artist_key
from app.recommendation_scoring import stable_jitter

T = TypeVar("T")


def weighted_order(
    keys: Iterable[str],
    weights: dict,
    default: float = 1.0,
    *,
    context: object = "",
) -> List[str]:
    """Детерминированный взвешенный порядок для заданного контекста.

    Раньше выдача строилась вокруг ФИКСИРОВАННОГО топа по весу (top-12 в
    flow.py, сортировка по play_count в recommendations.py) — набор артистов не
    менялся от запроса к запросу, и в выдаче крутились одни и те же, хотя в
    библиотеке их сотни. Взвешенная выборка без повторов (Efraimidis-Spirakis:
    ключ u^(1/w)) оставляет любимых чаще впереди. Псевдослучайный ``u`` берётся
    из стабильного хэша контекста: выдачу можно воспроизвести офлайн, а смена
    контекста всё равно ротирует набор.
    """
    return sorted(
        list(keys),
        key=lambda k: stable_jitter(context, k)
        ** (1.0 / max(weights.get(k, default), 1e-6)),
        reverse=True,
    )


# Разделители коллабораций. Запятая — формат радио YT Music ("A, B"),
# остальное приходит из SoundCloud и локальных тегов ("A & B", "A feat. B").
# Без них "ONOKAMI" и "ONOKAMI & Гущина Анастасия" — два разных артиста, и
# один и тот же исполнитель шёл в выдаче двумя треками ПОДРЯД.
# Компромисс с "&": имя вроде "Simon & Garfunkel" схлопнется до "simon" и
# может слиться с посторонним артистом Simon. Ключ используется ТОЛЬКО для
# разнообразия (кап и разнос), не для весов вкуса, поэтому цена ошибки —
# лишний разнос двух треков, а не искажение профиля.
_COLLAB_SPLIT = re.compile(
    r"\s*,\s*|\s+(?:&|x|vs\.?|feat\.?|ft\.?)\s+", re.IGNORECASE
)


def primary_artist_name(name: str) -> str:
    """Имя ПЕРВОГО артиста строки: "A, B feat. C" -> "A"."""
    return _COLLAB_SPLIT.split((name or "").strip(), 1)[0].strip()


def primary_artist_key(name: str) -> str:
    """Ключ по ПЕРВОМУ артисту строки.

    Радио YT Music отдаёт коллабы как "A, B" — по полной строке это выглядит
    другим артистом, и один и тот же исполнитель проскакивает все ограничения
    на повторы.
    """
    return artist_key(primary_artist_name(name))


def artist_part_keys(name: str) -> list:
    """Ключи всех участников строки артиста: "A, B feat. C" -> [a, b, c]."""
    return [key for key in (artist_key(part) for part in _COLLAB_SPLIT.split(name or "")) if key]


def _gap_weight(gap: int, min_gap: int) -> float:
    """Насколько артист «остыл» с прошлого появления: множитель веса 0..1.

    Мягкая версия кулдауна для случая, когда жёсткий невыполним. Квадрат, а не
    линия: разнос в половину нужного должен быть заметно менее вероятен, а не
    вдвое.
    """
    if gap >= min_gap:
        return 1.0
    if gap <= 1:
        return 0.0  # подряд — никогда, пока остаётся хоть один другой артист
    return (gap / min_gap) ** 2


def _spread_targets(total: int, count: int) -> List[int]:
    """Позиции для ``count`` элементов, равномерно разнесённые по ``total``.

    Центры равных отрезков, а не первые ``count`` мест: при 4 элементах на 15
    позиций это 1, 5, 9, 13. Пока доля меньше половины, нулевая позиция не
    занимается вовсе — и для волны это как раз то, что нужно: открывать её
    знакомым хуже всего, а дальше знакомое работает опорными точками.
    """
    if total <= 0 or count <= 0:
        return []
    count = min(count, total)
    step = total / count
    targets: List[int] = []
    for index in range(count):
        target = min(total - 1, int(step * (index + 0.5)))
        if targets and target <= targets[-1]:
            # Плотная доля: держим строго возрастающий порядок, иначе два
            # элемента схлопнулись бы в одну позицию.
            target = targets[-1] + 1
        if target > total - 1:
            break
        targets.append(target)
    return targets


def _artist_fits(items, position: int, key: str, min_gap: int, artist_getter) -> bool:
    """Не окажется ли вставка на ``position`` ближе ``min_gap`` к тому же артисту."""
    left = max(0, position - (min_gap - 1))
    right = min(len(items), position + min_gap - 1)
    return all(
        primary_artist_key(artist_getter(items[index])) != key
        for index in range(left, right)
    )


def spread_into(
    ordered,
    extra,
    artist_getter=lambda item: getattr(item, "artist", None),
    min_gap: int = 3,
):
    """Вставить ``extra`` равными интервалами в уже упорядоченный ``ordered``.

    Нужно там, где часть порции отобрана по КВОТЕ, а не по общему рейтингу:
    квота набирается до того, как определён порядок, и поэтому лежит в списке
    блоком. Для потока это слышно — волна открывалась пачкой уже знакомого (см.
    ``routers.flow`` и квоту лайков), хотя смысл квоты в том, чтобы знакомое
    встречалось по ходу волны, а не в том, чтобы стоять первым.

    Порядок ``ordered`` сохраняется: он уже разнесён по артистам
    (``interleave_artists``), и вставка не должна ломать этот разнос. Поэтому
    элемент садится не строго в свою позицию, а в ближайшую к ней, где не
    встанет ближе ``min_gap`` к своему же артисту. Если первая целевая позиция
    не нулевая, начало остаётся за ``ordered``. Если подходящей позиции нет —
    в свою, как и ``interleave_artists``, который тоже ослабляет кулдаун, когда
    выполнить его нечем.
    """
    result = list(ordered)
    extra = list(extra)
    if not extra:
        return result
    if not result:
        return extra
    targets = _spread_targets(len(result) + len(extra), len(extra))
    # Artist cooldown must not pull a sparse quota into the opening slot.
    floor = 1 if targets[0] > 0 else 0
    for target, item in zip(targets, extra):
        key = primary_artist_key(artist_getter(item))
        position = max(target, floor)
        for offset in (0, 1, -1, 2, -2):
            probe = target + offset
            if probe < floor or probe > len(result):
                continue
            if _artist_fits(result, probe, key, min_gap, artist_getter):
                position = probe
                break
        position = min(position, len(result))
        result.insert(position, item)
        # Следующий вставляемый — строго правее: иначе разнесённая по порции
        # квота снова собралась бы в пачку из-за поиска места.
        floor = position + 1
    # Позиций меньше, чем элементов, бывает только при ``extra`` длиннее самой
    # выдачи, то есть никогда при квоте меньше порции. Если всё же случится —
    # сохранить треки важнее, чем разнос.
    for item in extra[len(targets):]:
        result.append(item)
    return result


def interleave_artists(
    items,
    artist_getter=lambda item: getattr(item, "artist", None),
    min_gap: int = 3,
    previous_artists=None,
    context: object = "",
    preserve_order: bool = False,
):
    """Разносит треки одного артиста, не превращая выдачу в ротацию.

    Раньше сравнивался только непосредственно предыдущий трек, из-за чего
    выдача легко скатывалась в A B A B A — «одни и те же артисты почти
    подряд». previous_artists (хвост прошлой порции, по порядку) продолжает
    разнос между подгрузками потока.

    Выбор следующего артиста псевдослучайный и воспроизводимый для заданного
    context, с весом по числу неотданных треков.
    preserve_order сохраняет приоритет входного ранжирования среди доступных
    артистов: нужен нейтральному старту, где случайная перестановка вытеснила
    бы проверенные жанры запасными треками без метаданных.
    Детерминированный критерий («берём артиста с наибольшим числом оставшихся»)
    вместе с жёстким кулдауном оставлял ровно одну возможную последовательность:
    артист освобождается точно через min_gap позиций, и тот же критерий выбирает
    его снова в том же порядке. Порция из трёх-четырёх артистов выходила строго
    A B C A B C A B C — «артисты чередуются». Вес по числу оставшихся треков
    сохраняет смысл прежнего критерия: редкие артисты не тратятся в начале,
    иначе хвост выдачи схлопывается в блок самого представленного.

    Кулдаун min_gap жёсткий, ПОКА он оставляет выбор хотя бы из двух артистов.
    На d артистах требование «не ближе d-1» выполнимо единственным способом —
    ротацией, поэтому там, где кулдаун диктует следующего артиста однозначно, он
    становится мягким (_gap_weight): недобравший разнос артист получает
    квадратично меньший вес, но остаётся возможным, и периодичность ломается.
    Два трека одного артиста подряд не идут никогда, пока есть альтернатива.
    """
    remaining = list(items)
    # Ключи считаем один раз: primary_artist_key — регулярка, а выбор идёт по
    # всему остатку на каждой позиции.
    keys = [primary_artist_key(artist_getter(item)) for item in remaining]
    counts = Counter(keys)
    ordered = []
    # artist -> позиция последнего появления. Хвост прошлой порции сидим
    # отрицательными позициями: артист с конца прошлой выдачи ещё «горячий».
    last_pos: dict = {}
    prev = list(previous_artists or [])[-min_gap:]
    for offset, artist in enumerate(prev):
        last_pos[artist] = offset - len(prev)

    while remaining:
        # Внутри артиста порядок не меняем: выше в списке то, что вызывающий
        # счёл релевантнее.
        first_index: dict = {}
        for i, key in enumerate(keys):
            first_index.setdefault(key, i)
        gaps = {key: len(ordered) - last_pos.get(key, -min_gap) for key in counts}

        cooled = [key for key, gap in gaps.items() if gap >= min_gap]
        if len(cooled) >= 2:
            pool, weights = cooled, [counts[key] for key in cooled]
        else:
            # Кулдаун оставил не больше одного варианта — ослабляем его, иначе
            # выбора нет и порядок вырождается в цикл.
            scored = {
                key: counts[key] * _gap_weight(gaps[key], min_gap) for key in counts
            }
            pool = [key for key, weight in scored.items() if weight > 0]
            weights = [scored[key] for key in pool]

        if pool and preserve_order:
            key = min(pool, key=first_index.get)
        elif pool:
            weighted_keys = list(zip(pool, weights))
            position_context = f"{context}:{len(ordered)}"
            key = max(
                weighted_keys,
                key=lambda pair: stable_jitter(position_context, pair[0])
                ** (1.0 / max(pair[1], 1e-6)),
            )[0]
        else:
            # Все «горячие»: остался один артист — берём самого давнего.
            key = max(counts, key=lambda k: (gaps[k], counts[k]))

        index = first_index[key]
        ordered.append(remaining.pop(index))
        keys.pop(index)
        counts[key] -= 1
        if not counts[key]:
            del counts[key]
        last_pos[key] = len(ordered) - 1

    return ordered


def mmr(
    items: List[T],
    pair_scores: dict,
    id_of: Callable[[T], int] = lambda t: t.id,
    lambda_: float = 0.75,
) -> List[T]:
    """Maximal Marginal Relevance: жадный отбор с штрафом за похожесть.

    cap_per_artist — это MMR с бинарной похожестью «тот же артист или нет». Он
    не видит случай, когда артисты формально разные, но все из одной тусовки и
    звучат одинаково: выдача выглядит разнообразной, а на слух одно и то же.
    Здесь похожесть берётся из co-occurrence (cooccurrence.pair_scores) — то
    есть по общей аудитории, а не по имени.

    Релевантность — позиция во ВХОДНОМ порядке (вызывающий уже отсортировал по
    вкусу), поэтому список должен приходить упорядоченным. lambda_ — ручка
    «релевантность против разнообразия»: 1.0 сохраняет входной порядок.
    """
    if len(items) < 3 or not pair_scores:
        return list(items)

    n = len(items)
    rel = {id(t): 1.0 - i / n for i, t in enumerate(items)}
    remaining = list(items)
    ordered: List[T] = [remaining.pop(0)]  # самый релевантный — всегда первый
    picked_ids = [id_of(ordered[0])]

    while remaining:
        best, best_score = 0, None
        for i, item in enumerate(remaining):
            tid = id_of(item)
            sim = max((pair_scores.get((tid, p), 0.0) for p in picked_ids), default=0.0)
            score = lambda_ * rel[id(item)] - (1.0 - lambda_) * sim
            if best_score is None or score > best_score:
                best, best_score = i, score
        item = remaining.pop(best)
        ordered.append(item)
        picked_ids.append(id_of(item))

    return ordered


def take_capped(
    items: List[T],
    n: int,
    max_per_artist: int = 2,
    artist_of: Callable[[T], str] = lambda t: t.artist,
    used: Optional[dict] = None,
) -> Tuple[List[T], List[T]]:
    """Берёт до n элементов, соблюдая лимит на артиста; возвращает (взятые, остаток).

    Заменяет связку demote_over_cap + срез, которая лимит фактически не держала:
    demote уводил сверх-капные треки в хвост, но следующий же `items[:quota]`
    затягивал их обратно, стоило капнутой части оказаться короче квоты (а она
    короче тем чаще, чем дальше сессия — exclude растёт, локальный пул беднеет).

    `used` — счётчик занятых артистом мест. Он ПЕРЕЖИВАЕТ вызовы и обновляется
    на месте: один бюджет на локальных и внешних кандидатов сразу и на
    несколько последних подгрузок подряд. Отдельный кап на каждый пул и на
    каждую порцию по 15 треков позволял артисту брать по 2 трека бесконечно —
    это и читалось как «один и тот же артист снова и снова».

    Сверх-капные элементы не выбрасываются, а уходят в остаток: на бедном
    каталоге вызывающий доберёт их через take_overflow, иначе порция схлопнется
    до пары треков.
    """
    if used is None:
        used = {}
    picked: List[T] = []
    rest: List[T] = []
    for item in items:
        if len(picked) >= n:
            rest.append(item)
            continue
        key = primary_artist_key(artist_of(item))
        if used.get(key, 0) >= max_per_artist:
            rest.append(item)
            continue
        used[key] = used.get(key, 0) + 1
        picked.append(item)
    return picked, rest


def take_overflow(
    items: List[T],
    n: int,
    artist_of: Callable[[T], str] = lambda t: t.artist,
    used: Optional[dict] = None,
) -> List[T]:
    """Последний резерв: добор СВЕРХ лимита, начиная с наименее занятых артистов.

    Нужен там, где короткая порция хуже повтора (волна на бедном каталоге). В
    отличие от простого среза остатка, выбирает наименее представленных в уже
    набранном — повтор достаётся тому, кто мозолил глаза меньше всех.

    Выбираем ПОШАГОВО, обновляя занятость после каждого элемента. Прежняя
    версия сортировала список один раз и резала срезом — а это значит, что все
    треки наименее занятого артиста попадали в выдачу СПЛОШНЫМ блоком (шесть
    подряд, если их шесть). На бедном каталоге через этот добор проходит почти
    вся порция, поэтому именно он и читался как «один и тот же артист снова и
    снова», несмотря на кап и на разнос в interleave_artists.
    """
    if n <= 0:
        return []
    used = used if used is not None else {}
    pool = list(items)
    picked: List[T] = []
    while pool and len(picked) < n:
        # min по ключу стабилен: внутри равной занятости сохраняется исходный
        # порядок по релевантности.
        index = min(
            range(len(pool)),
            key=lambda i: used.get(primary_artist_key(artist_of(pool[i])), 0),
        )
        item = pool.pop(index)
        key = primary_artist_key(artist_of(item))
        used[key] = used.get(key, 0) + 1
        picked.append(item)
    return picked


def cap_per_artist(
    items: List[T],
    max_per_artist: int = 2,
    artist_of: Callable[[T], str] = lambda t: t.artist,
    used: Optional[dict] = None,
) -> List[T]:
    """Возвращает items в исходном порядке, отбросив те, что превышают лимит
    max_per_artist на артиста (первые max_per_artist по каждому — в приоритете,
    т.к. порядок обычно уже отсортирован по релевантности/популярности).

    used — общий счётчик занятых мест (см. take_capped): позволяет держать один
    лимит на несколько последовательных вызовов вместо отдельного на каждый.
    Обновляется на месте, если передан."""
    counts: dict = used if used is not None else {}
    result: List[T] = []
    for item in items:
        key = primary_artist_key(artist_of(item))
        n = counts.get(key, 0)
        if n >= max_per_artist:
            continue
        counts[key] = n + 1
        result.append(item)
    return result


def soft_artist_rerank(
    items: List[T],
    score_of: Callable[[T], float],
    *,
    artist_of: Callable[[T], str] = lambda t: t.artist,
    repeat_penalties: tuple[float, ...] = (0.0, 0.15, 0.45, 1.0),
    limit: Optional[int] = None,
) -> List[T]:
    """Greedily rerank with a progressively stronger artist repeat penalty.

    Unlike a hard cap this keeps a highly relevant repeat available when the
    catalogue is sparse, while naturally preferring comparable alternatives.

    Скор и ключ артиста считаются один раз на элемент: жадный отбор — O(n²)
    сравнений, и пересчёт score_of внутри цикла стоил /recommendations ~80 тыс.
    вызовов скоринга (6-8с холодного ответа на ~400 кандидатах). ``limit`` —
    сколько элементов реально нужно вызывающему; хвост дальше не упорядочивается.
    """
    # Штраф зависит только от того, сколько раз артист уже выбран, поэтому
    # лучший кандидат каждого артиста — его самый высокий скор, а после выбора
    # меняется значение одного артиста. Куча по артистам вместо полного прохода
    # на каждом шаге: O(n log n) вместо O(n²) (поток ранжирует ~300 кандидатов
    # на порцию, замер 2026-10-13 — ~0.1 с CPU на порцию). Порядок тот же, что
    # у прежнего жадного прохода: максимум score - penalty, при равенстве —
    # кандидат, стоявший во входе раньше.
    groups: dict[str, list] = {}
    for index, item in enumerate(items):
        key = primary_artist_key(artist_of(item))
        groups.setdefault(key, []).append((float(score_of(item)), index, item))
    for group in groups.values():
        group.sort(key=lambda entry: (-entry[0], entry[1]))
    wanted = sum(len(group) for group in groups.values())
    if limit is not None:
        wanted = min(limit, wanted)
    last_penalty = len(repeat_penalties) - 1
    positions = dict.fromkeys(groups, 0)
    heap = [(-(group[0][0] - repeat_penalties[0]), group[0][1], key) for key, group in groups.items()]
    heapq.heapify(heap)
    result: List[T] = []
    while len(result) < wanted:
        _value, _index, key = heapq.heappop(heap)
        group = groups[key]
        position = positions[key]
        result.append(group[position][2])
        position += 1
        positions[key] = position
        if position < len(group):
            penalty = repeat_penalties[min(position, last_penalty)]
            score, index, _item = group[position]
            heapq.heappush(heap, (-(score - penalty), index, key))
    return result


def diversity_rerank(
    items: List[T],
    score_of: Callable[[T], float],
    *,
    artist_of: Callable[[T], str] = lambda t: getattr(t, "artist", ""),
    is_exploration: Optional[Callable[[T], bool]] = None,
    min_artist_gap: int = 5,
    repeat_penalty: float = 0.12,
    exploration_every: int = 4,
    previous_artists: Optional[Iterable[str]] = None,
    limit: Optional[int] = None,
) -> List[T]:
    """Пост-ранжирование (Этап 2: Diversity Reranker) поверх скоров ансамбля.

    1. Окно разнесения артистов (Artist Spacing): жадный проход, один и тот же
       артист не ставится чаще, чем раз в ``min_artist_gap`` (по умолчанию 5) треков,
       включая хвост ``previous_artists`` прошлой порции.
    2. Штраф за повторы в подборке: каждый следующий трек того же артиста внутри
       одной выдачи получает штраф ``repeat_penalty * count_in_slate``.
    3. Квота на новизну (Exploration): каждый ``exploration_every``-й слот
       (по умолчанию каждый 4-й — 25%, в коридоре 20–30%) жёстко резервируется
       под кандидатов с ``is_exploration(item) == True`` (``ua_prev_cnt == 0``
       или свежий релиз ``item_prev_cnt == 0``).

    Если на шаге нет ни одного кандидата, удовлетворяющего жёсткому окну
    ``min_artist_gap``, выбирается кандидат с максимальной дистанцией от своего
    последнего появления (мягкая деградация на бедном каталоге).
    """
    if not items:
        return []

    wanted = len(items) if limit is None else min(max(0, int(limit)), len(items))
    if wanted == 0:
        return []

    gap = max(1, int(min_artist_gap))
    penalty_step = max(0.0, float(repeat_penalty))

    # Предвычисляем скоры, ключи артистов и флаг exploration за O(N)
    pool = [
        (
            index,
            float(score_of(item)),
            primary_artist_key(artist_of(item)),
            bool(is_exploration(item)) if is_exploration is not None else False,
            item,
        )
        for index, item in enumerate(items)
    ]

    # История позиций артистов с учётом хвоста прошлой порции
    prev_tail = [
        primary_artist_key(a)
        for a in (previous_artists or ())
        if a and primary_artist_key(a)
    ][-(gap - 1):] if gap > 1 else []

    last_pos: dict[str, int] = {}
    for offset, akey in enumerate(prev_tail):
        last_pos[akey] = offset - len(prev_tail)

    artist_counts: Counter = Counter()
    used = [False] * len(pool)
    result: List[T] = []

    def _pick_best(slot: int, *, require_exploration: bool, enforce_gap: bool) -> Optional[int]:
        best_i: Optional[int] = None
        best_key: Optional[tuple] = None
        for i, (orig_idx, base_score, akey, is_exp, _item) in enumerate(pool):
            if used[i]:
                continue
            if require_exploration and not is_exp:
                continue
            prev_p = last_pos.get(akey)
            dist = (slot - prev_p) if (akey and prev_p is not None) else gap
            if enforce_gap and akey and dist < gap:
                continue
            eff_score = base_score - penalty_step * artist_counts[akey]
            # При ослаблении окна предпочитаем артиста, которого не было дольше
            cand_key = (
                min(dist, gap) if not enforce_gap else gap,
                eff_score,
                -orig_idx,
            )
            if best_key is None or cand_key > best_key:
                best_key = cand_key
                best_i = i
        return best_i

    for slot in range(wanted):
        need_exp = (
            is_exploration is not None
            and exploration_every > 0
            and ((slot + 1) % exploration_every == 0)
        )
        chosen: Optional[int] = None
        if need_exp:
            # Сначала ищем новизну с соблюдением окна разнесения артистов, затем мягко
            chosen = _pick_best(slot, require_exploration=True, enforce_gap=True)
            if chosen is None:
                chosen = _pick_best(slot, require_exploration=True, enforce_gap=False)
        if chosen is None:
            chosen = _pick_best(slot, require_exploration=False, enforce_gap=True)
        if chosen is None:
            chosen = _pick_best(slot, require_exploration=False, enforce_gap=False)
        if chosen is None:
            break

        used[chosen] = True
        _orig_idx, _base_score, akey, _is_exp, item = pool[chosen]
        result.append(item)
        if akey:
            last_pos[akey] = slot
            artist_counts[akey] += 1

    return result

