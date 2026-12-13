import os

os.environ.setdefault("SECRET_KEY", "test-secret")
os.environ.setdefault("DATABASE_URL", "sqlite://")
# Rate limits are not the subject of most unit tests.  Keeping their counters
# in process makes the suite self-contained instead of requiring the Docker
# Redis hostname merely to reset a fixture between tests.
os.environ.setdefault("RATE_LIMIT_STORAGE_URI", "memory://")
# Cache helpers are best-effort in production.  Use a loopback endpoint and
# tiny timeouts in tests so their cleanup fixtures fail fast when Redis is not
# running locally instead of adding several seconds to every case.
os.environ.setdefault("REDIS_HOST", "127.0.0.1")
os.environ.setdefault("REDIS_CONNECT_TIMEOUT", "0.05")
os.environ.setdefault("REDIS_SOCKET_TIMEOUT", "0.05")
# Фоновый сборщик библиотеки (app/slsk_harvest.py) стартует с приложением и
# сразу тянет сеть (ytmusic-каталог + slskd). Присваивание, а не setdefault:
# compose может протащить .env с включённым харвестом.
os.environ["SLSK_HARVEST"] = "0"
# Ежедневная рассылка пушей (app/push.py) — фоновый цикл, тестам не нужен.
os.environ["PUSH_ENABLED"] = "0"
# Deezer (app/routers/deezer.py) стоит первым в цепочке стрима и ходит в сеть,
# если найдёт ARL. Тесты цепочки его не ждут: выключаем, а тесты самого Deezer
# подменяют ARL явно.
os.environ["DEEZER_ARL"] = ""
os.environ["DEEZER_ARL_FILE"] = "/nonexistent/deezer_arl.txt"
# Минимальная стоимость bcrypt: при боевых 12 раундах каждый хэш/проверка
# пароля стоит ~0.25 с, а тесты 2FA/логина делают их десятками (см.
# app/auth.BCRYPT_ROUNDS).
os.environ.setdefault("BCRYPT_ROUNDS", "4")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import _warmup_ytdlp, app
from app.models import User
from app.auth import get_password_hash


def pytest_configure(config):
    config.addinivalue_line(
        "markers",
        "real_external_pools: тест внутренних частей провайдерских пулов — "
        "conftest не подменяет их пустышками (см. _no_external_pool_network)",
    )

# Прогрев yt-dlp (сборка YoutubeDL в отдельном потоке) шёл на КАЖДОМ старте
# TestClient, то есть в каждом тесте с фикстурой client: ~65 мс из ~70 мс её
# setup и примерно треть времени прогона. Тестам он не нужен — резолв в них
# подменён или не вызывается.
app.router.on_startup.remove(_warmup_ytdlp)

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def _reset_rate_limiter():
    app.state.limiter.reset()
    yield


@pytest.fixture(autouse=True)
def _flow_arm_control(monkeypatch):
    """Вариант A/B волны раздаётся случайно (flow_session.pick_arm) — тесты
    по умолчанию идут в control, session включают явно своим monkeypatch."""
    from app import flow_session

    monkeypatch.setattr(flow_session, "pick_arm", lambda rng=None: "control")


@pytest.fixture(autouse=True)
def _no_recent_verify_window(monkeypatch):
    """Вход без кода с того же IP после подтверждения (trusted_devices.
    RECENT_VERIFY_WINDOW_SEC): у TestClient все запросы с одного адреса, и
    тесты нового устройства шли бы мимо кода. Включают явно своим monkeypatch."""
    from app import trusted_devices
    from app.cache import clear_pattern

    monkeypatch.setattr(trusted_devices, "RECENT_VERIFY_WINDOW_SEC", 0)
    clear_pattern("auth:verified_ip:*")
    # Токены передачи сессии в PWA (session_handoff) тоже привязаны к id юзера.
    clear_pattern("auth:handoff*")
    yield
    clear_pattern("auth:verified_ip:*")
    clear_pattern("auth:handoff*")


@pytest.fixture(autouse=True)
def _reset_email_verification_tokens():
    """Токены и незавершённые регистрации живут 24 ч в общем Redis."""
    from app.cache import clear_pattern

    clear_pattern("email:verify:*")
    clear_pattern("email:registration:*")
    yield
    clear_pattern("email:verify:*")
    clear_pattern("email:registration:*")


@pytest.fixture(autouse=True)
def _reset_email_2fa_codes():
    """Коды входа, счётчики попыток и cooldown почтовой 2FA (TTL до 10 мин).
    Тот же повод, что у токенов подтверждения: sqlite выдаёт id с 1 каждому
    тесту, а cooldown от прошлого теста иначе запрещает выслать новый код."""
    from app.cache import clear_pattern

    clear_pattern("2fa:mail:*")
    yield
    clear_pattern("2fa:mail:*")


@pytest.fixture(autouse=True)
def _reset_password_tokens():
    """Ссылки восстановления одноразовые, но живут между тестами до часа."""
    from app.cache import clear_pattern

    clear_pattern("password:reset:*")
    yield
    clear_pattern("password:reset:*")


@pytest.fixture(autouse=True)
def _reset_recommendation_delivery_dedup():
    """Ключи дедупликации выдачи живут 60 с в общем Redis, а id юзеров
    повторяются между тестами — без очистки тест получил бы request_id
    выдачи из предыдущего теста и не записал бы свои показы."""
    from app.cache import clear_pattern

    clear_pattern("recs:*:delivery")
    yield
    clear_pattern("recs:*:delivery")


@pytest.fixture(autouse=True)
def _reset_admin_dashboard_cache():
    """Профили вкуса админки (admin:taste:<id>, 10 мин) и счётчики каталога
    живут в общем Redis, а id юзеров повторяются между тестами — без очистки
    дашборд отдал бы detected_* и счётчики из предыдущего теста."""
    from app.cache import clear_pattern

    clear_pattern("admin:*")
    yield
    clear_pattern("admin:*")


@pytest.fixture(autouse=True)
def _reset_yandex_cache():
    """Ответы Yandex Music кэшируются на 10 мин (yandex_music._CACHE_TTL), а
    тесты подменяют API под одни и те же ссылки — без очистки следующий тест
    получил бы коллекцию из предыдущего."""
    from app.cache import clear_pattern

    clear_pattern("yandex:*")
    yield
    clear_pattern("yandex:*")


@pytest.fixture(autouse=True)
def _reset_stream_route_marks():
    """Отметка «трек ушёл на YouTube» живёт 10 мин в общем Redis, а тесты
    гоняют стрим одних и тех же video_id — без очистки следующий тест
    пропустил бы матчи, которые сам и подменяет."""
    from app.cache import clear_pattern

    clear_pattern("ytdlp:route:*")
    yield
    clear_pattern("ytdlp:route:*")


@pytest.fixture(autouse=True)
def _reset_external_search_cache():
    """Выдача поиска YouTube Music / SoundCloud кэшируется на 10 мин, а тесты
    подменяют провайдеров под одни и те же строки — без очистки следующий тест
    получил бы выдачу предыдущего вместо своего мока."""
    from app.cache import clear_pattern

    patterns = (
        "ytmusic:search:*",
        "ytmusic:artist_cards:*",
        "ytmusic:artist_cover:*",
        "soundcloud:search:*",
    )
    for pattern in patterns:
        clear_pattern(pattern)
    yield
    for pattern in patterns:
        clear_pattern(pattern)


@pytest.fixture(autouse=True)
def _reset_import_cache():
    """Кэш подбора треков (import:match:*, 30 дней) и прогресс импорта
    (import:progress:*) — те же id источника и юзеров между тестами."""
    from app.cache import clear_pattern

    clear_pattern("import:*")
    yield
    clear_pattern("import:*")


@pytest.fixture(autouse=True)
def _reset_online_presence_markers():
    """Presence-маркеры админки живут 120 с в общем Redis, а sqlite выдаёт
    id юзеров с 1 в каждом тесте — без очистки юзер «онлайн» из прошлого
    теста оставался онлайн в следующем. Заодно сбрасываем память процесса о
    том, когда маркер ставился: иначе троттлинг решит, что он ещё свежий, и
    не поставит его заново после очистки Redis. Играющий now-playing тоже
    считается онлайном (routers/users._online_user_ids) и живёт до конца
    трека — его чистим вместе с маркерами."""
    from app.cache import clear_pattern
    from app.dependencies import _online_marked_at

    _online_marked_at.clear()
    clear_pattern("users:online:*")
    clear_pattern("users:now_playing:*")
    clear_pattern("users:activity:*")
    yield
    _online_marked_at.clear()
    clear_pattern("users:online:*")
    clear_pattern("users:now_playing:*")
    clear_pattern("users:activity:*")


@pytest.fixture(autouse=True)
def _reset_ytdlp_bot_check_backoff():
    """Глобальный бэкофф bot-check'а YouTube живёт в памяти процесса 3 минуты
    и переживает конец теста. Без сброса тест, который его открыл, ломает все
    последующие: резолв пропускает заблокированный выход и не зовёт yt-dlp,
    хотя тест ждёт именно его."""
    from app.routers import ytdlp

    ytdlp._bot_check_until.clear()
    yield
    ytdlp._bot_check_until.clear()


@pytest.fixture(autouse=True)
def _reset_slskd_backoff():
    """Предохранитель доступности slskd живёт в памяти процесса 60с и переживает
    конец теста. Без сброса тест, который его открыл (замокал ConnectError),
    ломает последующие: поиск/закачки отказывают мгновенно, хотя тест ждёт
    настоящих вызовов."""
    from app.routers import soulseek

    soulseek._slskd_down_until = 0.0
    yield
    soulseek._slskd_down_until = 0.0


@pytest.fixture(autouse=True)
def _reset_external_recommendation_cooldown():
    """Предохранитель внешних источников рекомендаций живёт 2 минуты в общем
    Redis (см. recommendations._EXTERNAL_COOLDOWN_KEY). Тот же повод, что у
    cooldown'а почтовой 2FA: тест, у которого провайдеры не замоканы и потому
    падают все до одного, открывает его и ломает все последующие — выдача
    приходит без внешних треков, хотя тест ждёт именно их."""
    from app.cache import clear_pattern

    clear_pattern("recs:external:*")
    yield
    clear_pattern("recs:external:*")


@pytest.fixture(autouse=True)
def _no_external_pool_network(request, monkeypatch):
    """Провайдерские пулы рекомендаций не должны ходить в сеть из юнит-тестов.

    Пул /recommendations считается фоном и живёт дольше ответа: реальный вызов
    (Last.fm/YouTube Music/SoundCloud) держал event loop TestClient'а в
    teardown до 20с бюджета на каждом тесте. Стабим сами пулы провайдеров, а
    не оркестратор (_external_recommendation_pool): тесты, которым нужна
    логика пула с замоканными ответами, патчат их поверх — их monkeypatch
    применяется позже и выигрывает (см. test_recommendations.py).

    Тесты САМИХ пулов (внутренности с замоканными beets/резолверами)
    помечаются @pytest.mark.real_external_pools.
    """
    if not request.node.get_closest_marker("real_external_pools"):
        async def _empty(*_args, **_kwargs):
            return []

        monkeypatch.setattr("app.routers.flow._lastfm_pool", _empty)
        monkeypatch.setattr("app.routers.flow._favorite_artist_pool", _empty)
        monkeypatch.setattr("app.routers.flow._similar_pool", _empty)
        monkeypatch.setattr("app.routers.flow._tag_pool", _empty)
        # Artist pages supplement YouTube with a metadata catalogue. Tests of
        # the catalogue patch its HTTP layer explicitly; other tests stay offline.
        monkeypatch.setattr("app.catalog_releases.yandex_artist_albums", _empty)

        async def _no_artist_cover(*_args, **_kwargs):
            return None

        monkeypatch.setattr("app.routers.ytdlp.ytmusic_artist_cover", _no_artist_cover)

    # Фоновой матчинг ytmusic→SoundCloud (порция потока/поиск) тоже не должен
    # ходить в сеть из юнит-тестов: стабим сам поиск эквивалента, а не
    # планировщик — его дедуп и ограничение бёрста должны работать как есть.
    # Тесты самого матчера патчат его поверх.
    async def _no_sc_match(*_args, **_kwargs):
        return None

    monkeypatch.setattr(
        "app.routers.soundcloud.find_soundcloud_equivalent", _no_sc_match
    )

    # Soulseek-матчинг — тот же принцип (см. комментарий выше): без стаба
    # планировщик из _schedule_audio_matches погонял бы slskd-поиски.
    async def _no_slsk_match(*_args, **_kwargs):
        return None

    monkeypatch.setattr(
        "app.routers.soulseek.find_soulseek_equivalent", _no_slsk_match
    )

    # Автоподсказки оригиналов цензурных треков (app/censorship.py) стрим
    # запускает фоном: без стабов они ходили бы в каталог YouTube Music и в
    # поиск SoundCloud. Тесты подсказок патчат их поверх.
    async def _no_candidates(*_args, **_kwargs):
        return []

    monkeypatch.setattr("app.censorship.find_candidates", _no_candidates)

    async def _no_audio_check(*_args, **_kwargs):
        return None, None

    monkeypatch.setattr("app.censorship.compare_with_candidates", _no_audio_check)
    monkeypatch.setattr("app.routers.deezer._ytmusic_meta_blocking", lambda *_a, **_kw: None)
    yield


@pytest.fixture()
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def create_user(db, username="alice", password="password123", is_admin=False,
                email_verified=True):
    # email_verified=True по умолчанию: почти всем тестам нужен юзер, который
    # может войти, а без подтверждения /login отдаёт 403. Тесты самого
    # подтверждения передают False явно.
    user = User(
        username=username,
        email=f"{username}@example.com",
        hashed_password=get_password_hash(password),
        is_admin=is_admin,
        email_verified=email_verified,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def trust_device(db, user_id: int, label="Тестовое устройство") -> str:
    """Делает устройство доверенным и возвращает его токен для заголовка.

    Пройти реальный шаг подтверждения в тесте нельзя: код лежит в Redis
    bcrypt-хэшем и обратно не достаётся. Тестам, которым нужен именно
    одношаговый вход, проще записать доверие напрямую — сам механизм
    подтверждения покрыт в test_trusted_devices.py.
    """
    from app.models import user_trusted_devices
    from app.trusted_devices import generate_device_token, hash_device_token

    token = generate_device_token()
    db.execute(
        user_trusted_devices.insert().values(
            user_id=user_id,
            token_hash=hash_device_token(token),
            label=label,
        )
    )
    db.commit()
    return token


def auth_headers(client, username="alice", password="password123"):
    """Заголовок с полноценным access-токеном, в обход /login.

    Через /login больше нельзя: вход с незнакомого устройства требует второй
    фактор (см. trusted_devices), а в тесте его нечем закрыть — код к письму
    не достать. Тестам ниже нужен просто авторизованный запрос, поэтому токен
    выписываем напрямую; сам вход проверяется в
    test_email_2fa.py и test_trusted_devices.py.
    """
    from app.auth import create_access_token

    return {"Authorization": f"Bearer {create_access_token({'sub': username})}"}


@pytest.fixture()
def member_headers(client, db):
    """Member access for catalog tests; guest access has its own checks."""
    user = create_user(db, username="catalog_reader")
    return auth_headers(client, username=user.username)
