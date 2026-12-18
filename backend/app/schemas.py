import re

from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Dict, Optional, List
from datetime import datetime

from app.identifiers import UUIDString
from app import storage


class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: Optional[str] = None


class UserCreate(BaseModel):
    """Регистрация.

    full_name НЕ спрашиваем: поле осталось в профиле (сайдбар показывает его
    вместо username, поиск ищет и по нему), но заполнять его на входе незачем —
    лишний шаг в форме ради необязательных данных.

    captcha_token — одноразовый токен виджета Turnstile. None допустим ровно
    тогда, когда каптча на сервере не настроена (см. app.captcha).
    """
    username: str
    email: EmailStr
    password: str
    captcha_token: Optional[str] = None


class CaptchaConfig(BaseModel):
    """Что фронту рисовать на форме регистрации.

    required=false — каптча на сервере не настроена: виджета нет, регистрация
    принимается без токена.
    """
    required: bool = False
    provider: str = "turnstile"
    site_key: Optional[str] = None


PROFILE_WIDGET_KEYS = (
    "listening_time",
    "member_since",
    "liked_tracks_count",
    "favorite_track",
    "favorite_artist",
    "favorite_genre",
)
PROFILE_WIDGET_KEY_SET = frozenset(PROFILE_WIDGET_KEYS)


class UserResponse(UserBase):
    id: UUIDString
    avatar_url: Optional[str] = None
    banner_url: Optional[str] = None
    bio: Optional[str] = None
    profile_accent: str = "#ff2d55"
    profile_show_likes: bool = True
    profile_show_playlists: bool = True
    profile_widgets: List[str] = []
    is_active: bool
    is_admin: bool = False
    email_verified: bool = False
    email_2fa_enabled: bool = False
    onboarding_completed: bool = False
    player_setup_completed: bool = False
    player_unboxing_seen: bool = False
    profile_setup_seen: bool = False
    preferred_genres: List[str] = []
    preferred_artists: List[str] = []
    excluded_artists: List[str] = []
    discovery_ratio: float = 0.2
    flow_tuning: Dict[str, float] = {}
    created_at: datetime

    class Config:
        from_attributes = True


class UserProfileUpdate(BaseModel):
    username: Optional[str] = None
    full_name: Optional[str] = Field(None, max_length=80)
    bio: Optional[str] = Field(None, max_length=280)
    profile_accent: Optional[str] = Field(None, max_length=7)
    profile_show_likes: Optional[bool] = None
    profile_show_playlists: Optional[bool] = None
    profile_widgets: Optional[List[str]] = None

    @field_validator("profile_widgets")
    @classmethod
    def validate_profile_widgets(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return None
        cleaned = list(dict.fromkeys(str(item).strip() for item in value if str(item).strip()))
        for key in cleaned:
            if key not in PROFILE_WIDGET_KEY_SET:
                raise ValueError(f"Unknown profile widget: {key}")
        return cleaned

    @field_validator("username")
    @classmethod
    def validate_username(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        value = value.strip().lstrip("@")
        if not re.fullmatch(r"[A-Za-z0-9_]{3,32}", value):
            raise ValueError("username must be 3-32 characters using letters, digits or underscore")
        return value

    @field_validator("profile_accent")
    @classmethod
    def validate_accent(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        value = value.strip()
        if not value:
            return "#ff2d55"
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
            raise ValueError("profile_accent must be a hex color")
        return value.lower()


class UserProfileUpdateResponse(UserResponse):
    access_token: Optional[str] = None


class PendingRegistrationResponse(UserBase):
    """Заявка принята, но строки в users до подтверждения ещё нет."""
    email_verified: bool = False
    # Секрет вкладки регистрации: по нему она сама получает вход, когда почту
    # подтвердят в любом браузере (POST /auth/register/claim). Только в ответе
    # /register; None — выдать не удалось, вход тогда по паролю.
    claim_token: Optional[str] = None


class RegistrationClaimRequest(BaseModel):
    claim_token: str


class RegistrationClaimResponse(BaseModel):
    """verified=False — почту ещё не подтвердили, вкладка поллит дальше."""
    verified: bool = False
    access_token: Optional[str] = None
    token_type: Optional[str] = None
    device_token: Optional[str] = None


class SessionHandoffResponse(BaseModel):
    """Одноразовый токен для приложения на экране «Домой» (см. session_handoff)."""
    token: str
    expires_in: int


class SessionHandoffClaimRequest(BaseModel):
    # Пусто — токен придёт cookie, если iOS скопировала её при установке.
    token: Optional[str] = Field(None, max_length=200)


class SessionHandoffClaimResponse(BaseModel):
    """signed_in=False — передавать нечего, вход как обычно."""
    signed_in: bool = False
    access_token: Optional[str] = None
    token_type: Optional[str] = None
    device_token: Optional[str] = None


class FlowTuningUpdate(BaseModel):
    liked: float = Field(0.5, ge=0.0, le=1.0)
    depth: float = Field(0.5, ge=0.0, le=1.0)
    variety: float = Field(0.5, ge=0.0, le=1.0)
    recent: float = Field(0.5, ge=0.0, le=1.0)


class UserPreferencesUpdate(BaseModel):
    """Обновление явных предпочтений и исключений авто-профиля."""
    preferred_genres: List[str] = []
    preferred_artists: List[str] = []
    excluded_artists: List[str] = []
    # Мягкий prior на открытие новых артистов. None (поле не прислали) означает
    # «не менять»: клиент, который сохраняет только жанры, не сбрасывает его.
    discovery_ratio: Optional[float] = Field(None, ge=0.0, le=1.0)
    # Тонкая настройка волны (app/flow_tuning.py). None — «не менять», как и
    # у discovery_ratio.
    flow_tuning: Optional[FlowTuningUpdate] = None


class ArtistCard(BaseModel):
    """Артист в сетке выбора любимых: фото и число фанатов (Deezer)."""
    name: str
    cover_url: Optional[str] = None
    fans: int = 0


class GenreOption(BaseModel):
    """Пункт списка жанров для выбора: технический ключ + подпись.

    Ключ — либо наш внутренний ключ (genre_keywords.GENRE_KEYWORDS), либо тег
    Last.fm ("black metal"): каталог собирает lastfm_genres. group — внутренний
    ключ, к которому тег сводится; UI раскладывает чипы по группам.
    """
    key: str
    label: str
    group: Optional[str] = None
    group_label: Optional[str] = None
    popularity: int = 0


class Token(BaseModel):
    access_token: str
    token_type: str
    # Токен доверенного устройства — приходит после успешного второго фактора.
    # Клиент кладёт его в localStorage и присылает заголовком X-Device-Token,
    # чтобы следующий вход с этого устройства не требовал код заново.
    device_token: Optional[str] = None


class LoginResult(BaseModel):
    """Ответ /auth/login.

    access_token/token_type приходят, когда второй фактор не нужен (2FA
    выключена И устройство знакомое). mfa_token — промежуточный: пароль
    верный, теперь нужен код. Ровно одно из этих полей заполнено.
    """
    access_token: Optional[str] = None
    token_type: Optional[str] = None
    mfa_token: Optional[str] = None
    mfa_required: bool = False
    # Способы подтверждения. Остался один — "email"; список, а не флаг, —
    # формат, который уже понимают клиенты.
    mfa_methods: List[str] = []
    # Код на почту уже отправлен этим ответом — фронту не надо звать /send.
    email_code_sent: bool = False
    # Код требуется не потому, что юзер включил 2FA, а потому что устройство
    # незнакомое. Фронт по этому флагу объясняет причину: иначе человек, не
    # включавший 2FA, не понимает, откуда взялся запрос кода.
    new_device: bool = False
    # Куда ушёл код (маскированный адрес) — для текста на экране ввода.
    email_masked: Optional[str] = None
    # Вход без кода с нового браузера на том же IP сразу после подтверждения
    # (см. trusted_devices.RECENT_VERIFY_WINDOW_SEC): браузер запоминается.
    device_token: Optional[str] = None


class TrustedDeviceResponse(BaseModel):
    """Устройство в списке настроек."""
    id: UUIDString
    label: str
    created_at: datetime
    last_seen_at: datetime
    # Запрос пришёл именно с этого устройства — фронт помечает его и не
    # предлагает отзыв «под собой».
    current: bool = False


class RevokeAllDevicesResponse(BaseModel):
    revoked: int


class MfaLoginRequest(BaseModel):
    """Второй шаг входа: код из письма. method — пережиток выбора между
    TOTP и почтой, принимается и игнорируется ради старых клиентов."""
    mfa_token: str
    code: str
    method: Optional[str] = None


class MfaEmailCodeRequest(BaseModel):
    """Выслать (или переслать) код на почту на втором шаге входа. Пароль здесь
    не нужен: mfa_token сам по себе доказывает, что пароль уже проверен."""
    mfa_token: str


class MfaEmailCodeResponse(BaseModel):
    """sent=false бывает и в норме: SMTP не настроен либо код уже выслан и
    действует cooldown. cooldown_seconds — сколько ждать до следующего письма."""
    sent: bool
    email_masked: str
    cooldown_seconds: int = 0


class TwoFactorStatus(BaseModel):
    """Статус почтовой 2FA в профиле."""
    email_2fa_enabled: bool = False
    # Адрес в маскированном виде: на экране настроек надо показать, КУДА
    # уйдёт код, но полный адрес там уже и так виден в профиле.
    email_masked: Optional[str] = None


class EmailTwoFactorSetupResponse(BaseModel):
    """Первый шаг включения почтовой 2FA: код ушёл на подтверждённый адрес."""
    sent: bool
    email_masked: str
    cooldown_seconds: int = 0


class EmailTwoFactorEnableRequest(BaseModel):
    """Подтверждение включения: код из письма + пароль (переподтверждение
    опасной операции)."""
    code: str
    password: str


class TwoFactorDisableRequest(BaseModel):
    password: str


class EmailChangeRequest(BaseModel):
    """Шаг 1 смены почты: новый адрес + пароль (сессии мало — смена почты
    отдаёт и сброс пароля, и почтовую 2FA)."""
    new_email: EmailStr
    password: str


class EmailChangeConfirm(BaseModel):
    """Шаг 2: код, пришедший на новый адрес."""
    code: str


class EmailVerifyRequest(BaseModel):
    """Переход по ссылке из письма: /verify-email?token=…"""
    token: str


class EmailVerifyResponse(BaseModel):
    email_verified: bool = True
    # New registrations can continue directly into onboarding after the
    # verification link has authenticated the email owner.
    access_token: Optional[str] = None
    token_type: Optional[str] = None
    # Браузер, открывший ссылку, запоминается как доверенное устройство —
    # как после кода на новом устройстве (см. Token.device_token).
    device_token: Optional[str] = None


class EmailResendRequest(BaseModel):
    """Повторная отправка письма. Пароль обязателен: без него любой перебором
    username засыпал бы чужой ящик письмами. На экране «проверьте почту»
    пароль уже введён, так что на UX это не влияет."""
    username: str
    password: str


class PasswordResetRequest(BaseModel):
    """Запрос всегда получает нейтральный ответ, чтобы не раскрывать email."""
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str


class MessageResponse(BaseModel):
    message: str


class TokenData(BaseModel):
    username: Optional[str] = None


class TrackBase(BaseModel):
    title: str
    artist: str
    album: Optional[str] = None
    duration: int
    genre: Optional[str] = None


class TrackCreate(TrackBase):
    file_path: str
    cover_url: Optional[str] = None


class TrackResponse(TrackBase):
    id: UUIDString
    cover_url: Optional[str] = None
    play_count: int
    release_date: Optional[datetime] = None
    created_at: datetime
    source: str = "local"
    external_id: Optional[str] = None
    stream_url: Optional[str] = None
    recommendation_id: Optional[str] = None
    recommendation_surface: Optional[str] = None
    recommendation_position: Optional[int] = None
    recommendation_score: Optional[float] = None
    recommendation_model_version: Optional[str] = None
    recommendation_protected_artist: bool = False
    recommendation_track_key: Optional[str] = None

    @field_validator("cover_url")
    @classmethod
    def _normalize_cover(cls, v: Optional[str]) -> Optional[str]:
        # Приводим обложки из MinIO к относительному прокси-пути (тот же
        # origin, что и app). Чинит и уже сохранённые legacy-записи со старым
        # http://localhost:9000/covers/… без миграции БД.
        return storage.normalize_cover_url(v)

    @field_validator("play_count", mode="before")
    @classmethod
    def _null_play_count(cls, v: Optional[int]) -> int:
        # Колонка nullable (default=0 только на ORM-вставке): строка с NULL
        # роняла сериализацию всей выдачи — поиск отдавал 500.
        return v or 0

    class Config:
        from_attributes = True


class ExternalTrackImport(BaseModel):
    """Payload для материализации внешнего трека (ytmusic/soulseek) в БД."""
    source: str
    external_id: str
    title: str
    artist: str
    album: Optional[str] = None
    duration: int = 0
    cover_url: Optional[str] = None
    stream_url: Optional[str] = None
    genre: Optional[str] = None
    # См. ExternalTrackResponse.is_explicit: оригинал, а не clean-версия.
    is_explicit: bool = False


class PlaylistBase(BaseModel):
    name: str
    description: Optional[str] = None
    cover_url: Optional[str] = None
    is_public: bool = True


class PlaylistCreate(PlaylistBase):
    pass


class PlaylistSummaryResponse(PlaylistBase):
    """Плейлист без треков — для списков и поиска. Отсутствие поля tracks
    важно: сериализация не трогает relationship и не тянет содержимое каждого
    плейлиста. track_count считается в том же SELECT (см. Playlist.track_count)."""
    id: UUIDString
    owner_id: UUIDString
    is_liked: bool = False
    origin: str = "manual"
    created_at: datetime
    updated_at: Optional[datetime] = None
    track_count: int = 0
    cover_urls: List[str] = []

    @field_validator("cover_urls", mode="before")
    @classmethod
    def _normalize_cover_urls(cls, value) -> List[str]:
        if not value:
            return []
        result: List[str] = []
        for item in value:
            normalized = storage.normalize_cover_url(item)
            if normalized and normalized not in result:
                result.append(normalized)
        return result[:4]

    class Config:
        from_attributes = True


class PlaylistResponse(PlaylistSummaryResponse):
    tracks: List[TrackResponse] = []


class ProfileFavoriteTrack(BaseModel):
    id: UUIDString
    title: str
    artist: str
    cover_url: Optional[str] = None
    play_count: int = 0


class ProfileFavoriteArtist(BaseModel):
    name: str
    play_count: int = 0
    cover_url: Optional[str] = None


class ProfileFavoriteGenre(BaseModel):
    key: str
    label: str


class UserProfileWidgetsData(BaseModel):
    listening_time_seconds: int = 0
    member_since: datetime
    liked_tracks_count: int = 0
    favorite_track: Optional[ProfileFavoriteTrack] = None
    favorite_artist: Optional[ProfileFavoriteArtist] = None
    favorite_genre: Optional[ProfileFavoriteGenre] = None


class UserProfileResponse(BaseModel):
    id: UUIDString
    username: str
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    banner_url: Optional[str] = None
    bio: Optional[str] = None
    profile_accent: str = "#ff2d55"
    profile_show_likes: bool = True
    preferred_genres: List[str] = []
    preferred_artists: List[str] = []
    created_at: datetime
    profile_show_playlists: bool = True
    profile_widgets: List[str] = []
    widgets_data: Optional[UserProfileWidgetsData] = None
    is_owner: bool = False
    stats: Dict[str, int] = {}
    playlists: List[PlaylistSummaryResponse] = []
    owner_playlists: List[PlaylistSummaryResponse] = []
    liked_tracks: List[TrackResponse] = []


class PlaylistUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    cover_url: Optional[str] = None
    is_public: Optional[bool] = None


class OfflineTrackReference(BaseModel):
    id: str = Field(max_length=512)
    db_id: Optional[UUIDString] = None
    source: Optional[str] = Field(None, max_length=40)
    external_id: Optional[str] = Field(None, max_length=512)


class OfflineLibraryRequest(BaseModel):
    tracks: List[OfflineTrackReference] = Field(default_factory=list, max_length=10000)


class SearchResponse(BaseModel):
    tracks: List[TrackResponse] = []
    playlists: List[PlaylistSummaryResponse] = []


class ImportRequest(BaseModel):
    """Импорт коллекции/трека по ссылке из внешнего сервиса."""
    url: str
    playlist_name: Optional[str] = None
    cookies_file: Optional[str] = None  # путь к cookies файлу для обхода CAPTCHA
    # Для профиля: ключи коллекций из превью (likes, playlist:<kind>).
    # None — импортировать все.
    collections: Optional[List[str]] = None
    # Id от клиента: под ним окно импорта опрашивает прогресс
    # (GET /api/import/progress/{import_id}).
    import_id: Optional[str] = None
    # Добавить все импортированные треки в плейлист «Понравившиеся».
    add_to_favorites: bool = False


class ImportPreviewTrack(BaseModel):
    title: str
    artist: str
    duration: int = 0
    cover_url: Optional[str] = None
    source: str  # исходный сервис (soundcloud/yandex)


class ImportPreviewCollection(BaseModel):
    """Коллекция профиля (Yandex Music): импортируется отдельным плейлистом."""
    key: str             # likes | playlist:<kind>
    title: str
    cover_url: Optional[str] = None
    track_count: int = 0


class ImportPreviewResponse(BaseModel):
    source: str          # soundcloud | yandex
    kind: str            # playlist | user | track | profile
    title: Optional[str] = None
    cover_url: Optional[str] = None
    track_count: int
    tracks: List[ImportPreviewTrack] = []
    collections: List[ImportPreviewCollection] = []  # только для kind=profile


class ImportResult(BaseModel):
    playlist: Optional[PlaylistResponse] = None
    # Импорт профиля создаёт по плейлисту на коллекцию; playlist — первый из них.
    playlists: List[PlaylistResponse] = []
    imported: int    # сколько треков добавлено в плейлист
    matched: int     # из них подобрано матчингом (не нативных)
    skipped: int     # не удалось сделать играбельными


class ExternalTrackResponse(BaseModel):
    id: str
    source: str
    external_id: str
    title: str
    artist: str
    album: Optional[str] = None
    duration: int
    cover_url: Optional[str] = None
    stream_url: str
    download_url: Optional[str] = None
    download_allowed: bool = False
    genre: Optional[str] = None
    # Provider-side popularity when the source exposes it (YT views,
    # SoundCloud playback_count).  Defaults keep older cached payloads valid.
    play_count: int = 0
    unique_listener_count: int = 0
    # Место в топе артиста у провайдера (0 — самый популярный), когда счётчика
    # нет, а порядок есть: треки со страницы артиста YT Music приходят без
    # views, но отсортированы по популярности. None — провайдер порядка не дал.
    provider_rank: Optional[int] = None
    # YT Music помечает оригинал (без цензуры) isExplicit; clean-версии флага
    # не имеют. False также для источников без такого понятия. При замене
    # цензурной версии звукозаписью из SoundCloud флаг переносится на неё —
    # трек остаётся explicit, просто источник другой (aggregate._uncensored).
    is_explicit: bool = False
    # Цензурная редакция: в поиске помечаем по clean-маркерам в названии
    # («Song (Clean)», «Song (Radio Edit)»). Фронт рисует бейдж; см.
    # aggregate._mark_clean.
    is_clean: bool = False
    # Где трек найден, если звук взят из другого источника: поиск по Deezer и
    # Spotify показывает их метаданные, а играет подобранную запись YouTube
    # Music. Фронт рисует по нему иконку сервиса на обложке.
    provider: Optional[str] = None
    recommendation_id: Optional[str] = None
    recommendation_surface: Optional[str] = None
    recommendation_position: Optional[int] = None
    recommendation_score: Optional[float] = None
    recommendation_model_version: Optional[str] = None
    recommendation_protected_artist: bool = False
    recommendation_track_key: Optional[str] = None


class LinkListenResponse(BaseModel):
    """Послушать ссылку (Spotify/Deezer/Yandex) без импорта: страница треков."""
    source: str          # spotify | deezer | yandex
    kind: str            # playlist | album | track | artist | likes
    title: Optional[str] = None
    cover_url: Optional[str] = None
    total: int           # треков в коллекции у источника
    offset: int
    next_offset: Optional[int] = None  # None — дальше страниц нет
    tracks: List[ExternalTrackResponse] = []
    skipped: int = 0     # сколько треков страницы не нашлось в YouTube Music


class RecommendationResponse(BaseModel):
    # The home recommender may return a local ORM-backed item or a provider
    # candidate. Restricting this field to TrackResponse made the surface
    # inherently bounded by the materialized database catalogue.
    tracks: List[TrackResponse | ExternalTrackResponse] = []
    playlists: List[PlaylistResponse] = []


class RecommendationEventPayload(BaseModel):
    """Client feedback for local or provider-backed recommendation items."""
    event_type: str = Field(..., min_length=2, max_length=32)
    track_id: Optional[UUIDString] = None
    source: Optional[str] = Field(None, max_length=32)
    external_id: Optional[str] = Field(None, max_length=512)
    title: Optional[str] = Field(None, max_length=512)
    artist: Optional[str] = Field(None, max_length=512)
    value: Optional[float] = None
    surface: Optional[str] = Field(None, max_length=64)
    position: Optional[int] = Field(None, ge=0, le=10000)
    request_id: Optional[str] = Field(None, max_length=128)
    algorithm_version: Optional[str] = Field(None, max_length=64)
    client_hour: Optional[int] = Field(None, ge=0, le=23)
    metadata: Optional[dict] = None


class ExternalPlaylistResponse(BaseModel):
    id: str
    source: str
    external_id: str
    title: str
    owner: Optional[str] = None
    cover_url: Optional[str] = None
    permalink_url: str  # ссылка для импорта через /api/import
    track_count: int = 0


class ExternalPlaylistDetail(BaseModel):
    playlist: ExternalPlaylistResponse
    tracks: List[ExternalTrackResponse] = []


class ExternalAlbumResponse(BaseModel):
    """Релиз исполнителя (альбом/сингл/EP) — карточка в карусели на его странице.

    Отдельный тип, а не ExternalPlaylistResponse: у альбома нет владельца и
    ссылки для импорта, зато есть год и тип релиза — по ним карусель делится на
    «Альбомы» и «Синглы и EP».
    """
    id: str            # "ytmusic:MPREb_..." — стабильный key для фронта
    source: str
    external_id: str   # browseId альбома у провайдера
    title: str
    artist: Optional[str] = None
    year: Optional[str] = None
    cover_url: Optional[str] = None
    track_count: int = 0
    # "Album" | "Single" | "EP" — как отдаёт провайдер.
    album_type: Optional[str] = None


class ExternalAlbumDetail(BaseModel):
    album: ExternalAlbumResponse
    tracks: List[ExternalTrackResponse] = []


class AlbumSaveRequest(BaseModel):
    """Какой альбом положить в медиатеку (source + id релиза у провайдера)."""
    source: str
    external_id: str


class AlbumSaveResponse(BaseModel):
    """Итог сохранения альбома в медиатеку (поля те же, что у ArtistSaveResponse)."""
    playlist_id: UUIDString
    name: str
    created: bool  # плейлист создан (False — дополнили существующий)
    added: int     # сколько треков добавлено этим вызовом
    total: int     # сколько всего треков в плейлисте


class ExternalSearchGrouped(BaseModel):
    """Внешняя выдача, разложенная по источникам.

    Поиск рисует источники отдельными секциями в фиксированном порядке, так что
    склеивать их на бэке незачем — фронту пришлось бы разбирать список обратно.
    """
    # Самые релевантные запросу треки обоих источников — показываются первыми,
    # из ytmusic/soundcloud они уже вычтены.
    top: List[ExternalTrackResponse] = []
    ytmusic: List[ExternalTrackResponse] = []
    soundcloud: List[ExternalTrackResponse] = []


class ArtistPageResponse(BaseModel):
    """Страница исполнителя: его треки одним плейлистом.

    Два списка вместо одного — потому что типы разные: у треков из библиотеки
    UUID (лайк и добавление в плейлист работают сразу), у внешних —
    строковый ("ytmusic:...", материализуются по действию пользователя).
    Порядок склейки на фронте: tracks, затем external.

    is_liked — исполнитель в избранном пользователя (User.preferred_artists,
    оттуда же его берёт волна). playlist_id — плейлист этого артиста, если он
    уже сохранён в медиатеку; по нему кнопка показывает «Открыть», а не
    «Добавить» повторно.

    albums — дискография с YouTube Music (карусель над списком треков). Пустой
    список — обычное дело: у провайдера релизов может не быть, а сам он мог и
    не ответить.
    """
    name: str
    cover_url: Optional[str] = None
    tracks: List[TrackResponse] = []
    external: List[ExternalTrackResponse] = []
    albums: List[ExternalAlbumResponse] = []
    is_liked: bool = False
    playlist_id: Optional[UUIDString] = None


class ArtistSummary(BaseModel):
    """Карточка исполнителя в выдаче поиска — ведёт на его страницу."""
    name: str
    cover_url: Optional[str] = None
    # Есть ли треки этого артиста в медиатеке (карточка помечается «в медиатеке»).
    in_library: bool = False


class ArtistNameRequest(BaseModel):
    name: str


class ArtistLikeResponse(BaseModel):
    name: str
    liked: bool


class ArtistSaveResponse(BaseModel):
    """Итог сохранения плейлиста исполнителя в медиатеку."""
    playlist_id: UUIDString
    name: str
    created: bool  # плейлист создан (False — дополнили существующий)
    added: int     # сколько треков добавлено этим вызовом
    total: int     # сколько всего треков в плейлисте
