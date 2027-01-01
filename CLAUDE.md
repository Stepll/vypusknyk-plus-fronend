# Випускник+ — Фронтенд

## Опис проекту

Інтернет-магазин кастомних шкільних стрічок та аксесуарів для шкільних свят.
Назва компанії: **Випускник +**

---

## Стек технологій

| Шар | Технологія |
|-----|-----------|
| Frontend | React + Vite |
| Мова | TypeScript |
| UI бібліотека | Ant Design (antd) |
| Анімації | CSS (бібліотеки анімацій немає) |
| Управління станом | MobX |
| Роутинг | React Router DOM |
| Google OAuth | @react-oauth/google — `GoogleOAuthProvider` в main.tsx, `useGoogleLogin` в Auth.tsx |
| Стилі | Tailwind CSS + окремі CSS файли на компонент |
| Backend | ASP.NET Core Web API (.NET 8), задеплоєний на Contabo |
| База даних | PostgreSQL + Entity Framework Core |

---

## Дизайн «Розкрій»

Магазин виглядає як стіл для розкрою: зелений килимок із сіткою, на ньому стрічки у справжніх пропорціях (100 × 10 см), кількість міряє жовтий сантиметр.

- **Кольори й спільні класи** лише в `src/index.css` (`--mat`, `--tape`, `--bg`, `--paper`, `--text`, `--muted`, `--line`, `--error`; `.page`, `.container`, `.page-title`, `.page-lead`, `.main-btn`, `.main-link`, `.paper`, `.mat`, `.page-empty`). Тема antd в `App.tsx`. Нових кольорів у стилях сторінок не додавати.
- **Килимок**: клас `.mat`, клітинка `--cell` = 10 см (у конструкторі значка 1 см). На всю ширину `CuttingMat`, смуга з однією стрічкою `MatStrip`.
- **Стрічка**: `RibbonEditorPreview` (`whole` показує всю довжину, на телефоні середину), збережений дизайн через `DesignRibbon`. Головний напис найбільший, ім'я, клас і школа дрібніші.
- **Жовтий** лише для сантиметра (`MeasuringTape`, `OrderTape`, список імен `NamesTextarea`) і коротких попереджень.
- Кути прямі, тіней мало, шрифт один: Commissioner (з npm). Без написів великими літерами, стрілок на кнопках, дрібних підписів над заголовками і кольорових градієнтів.
- **Каталог живе в адресі** (`utils/catalogQuery.ts`): фільтри, порядок і сторінка, по 24 товари. З адреси беруть список і браузер, і сервер. Фільтр замінює запис в історії, нова сторінка додає. Пошуковикам віддаємо сторінки всього каталогу, відфільтрований список вказує на `/catalog` (`catalogHead`).
- **Пошук у каталозі** (`pages/Catalog/CatalogSearch.tsx`, `?search=`): список оновлюється під час набору. Новий пошук скидає фільтри, далі їх можна вибрати знову: сервер віддає категорії й кольори лише знайдених товарів (`facetsPath`). Що саме вважати збігом, вирішує `ProductSearch` бекенду. Сторінки з пошуком мають `noindex`.
- **Картки каталогу** (`ProductCards`): мальована стрічка (без фото) широка на весь рядок, картинка 60% ширини; решта товарів звичайні, до трьох у ряд. Товар із фото теж широкий, якщо в адмінці вибрано широку форму (`previewWide`), фото там 5:1. Частину фото (`previewCrop`, частки від 0 до 1) вирізає `CroppedPhoto` (`ProductPicture`): 5:1 або 3:2, пропорції ті самі, що в `previewShape.ts` адмінки. Без вибраної частини у звичайній картці фото видно повністю (`contain`): у стрічок вони різних пропорцій, обрізане ховає напис. Широкі йдуть групами, звичайні заповнюють рядок без порожнього місця. Картка, що стоїть за кілька варіантів, раз на 8 секунд показує наступний: фото, назву, опис і посилання (`useVariantSlides`, варіанти в `variantPreviews` від сервера). Стоїть на місці, поки картка поза екраном, під мишкою чи у фокусі, а також коли в системі ввімкнено менше руху. Висоту тримає найдовша назва (`data-room`).
- **Наявність і варіанти**: товар `out_of_stock` має сторінку, але без кошика, у каталозі стоїть останнім, у `/order` і `llms.txt` пропускається. `variants` (лише в одного товару) показує `VariantPicker`: кожен варіант окрема сторінка, перехід зі `state.variant` лишає прокрутку, імена й кількість. Кожен рядок пропонує лише те, що є разом із вибраним вище, тому вибір не змінює мовчки того, що вже вибрано; рядок з одним значенням не показується. Якщо в рядку понад 10 значень (шаблони напису) або це «Зображення» (значки), замість кнопок маленькі фото. Однаковий кінець у всіх кольорах рядка («, золотистий» у дзвоників) на кнопках не пишеться, відтінки зразків, яких немає у фільтрі, у `shadeSample`. У каталозі група варіантів має одну картку (`onePerGroup` у `catalogPath`, `CardVariants`, ціна «від» найнижча в групі), а карта сайту й `llms.txt` беруть повний список. Артикул (`sku`) стоїть замість «Код товару», а в посиланнях `/order` код завжди ID.
- **Форми**: `Field` (підпис, помилка, примітка), `Choice` (вибір кнопками), `Section` (частина сторінки із заголовком), `Facts` (назва й значення), `Tabs`.
- Поля й кнопки на телефоні не нижчі за 44px, перевіряти на ширині 320, 390 і 1280.

---

## Правила коду

### Мова
- Весь код, змінні, функції, коментарі, назви файлів: **англійська**
- Текст інтерфейсу та контент: **українська**

### Без емодзі
Ніколи не використовувати емодзі — ні в UI, ні в коді, ні в коментарях.

### TypeScript
- Всі нові файли на TypeScript (`.tsx`, `.ts`)
- Явні типи та інтерфейси для пропсів, моделей стору та відповідей API
- Уникати `any`; використовувати `unknown` з подальшим звуженням типу

### Правила компонентів
- Один компонент — один файл
- Назва файлу = назва компонента: `ProductCard.tsx` експортує `ProductCard`
- `src/components/` — спільні; `src/pages/` — рівень маршруту

### Іменування файлів
| Тип | Конвенція | Приклад |
|-----|-----------|---------|
| Компоненти | PascalCase | `ProductCard.tsx` |
| Сторінки | PascalCase | `Home.tsx` |
| Хуки | camelCase + `use` | `useCart.ts` |
| Стори (MobX) | PascalCase + `Store` | `CartStore.ts` |
| Утиліти | camelCase | `formatPrice.ts` |
| CSS файли | та сама назва що й компонент | `ProductCard.css` |

### Стилі
- Кожен компонент з кастомними стилями — **власний CSS файл** в тій самій директорії
- Tailwind — для layout та відступів; CSS файли — для кастомних/брендових стилів
- Inline-стилі тільки для динамічно обчислюваних значень

### Адаптивність
- **Desktop-first**: `md:` для планшета, `sm:` для мобайлу

---

## Структура проекту

```
src/
  App.tsx                          # Кореневий компонент, маршрути, Ant Design тема
  │                                # AppInner — observer(), викликає settings.load() при монтуванні
  │                                # Якщо maintenance_mode=true → рендерить сторінку обслуговування з maintenance_text
  │                                # Всі маршрути всередині AppInner
  main.tsx
  index.css

  pages/
    About/                         # /about
    Account/                       # /account — огляд, замовлення, дизайни, знижки, профіль
    │                              # URL-based tab routing: /account (огляд), ?tab=orders|designs|discounts|profile
    │                              # useSearchParams: setTab викликає setSearchParams({}) для profile або { tab: t }
    │                              # Вкладки: Profile, MyOrders, SavedDesigns (рядок SavedDesign). Без підтвердженого email кнопка листа
    Auth/                          # /auth — вхід та реєстрація
    │                              # Google OAuth: useGoogleLogin (implicit flow) → access_token → loginWithGoogle()
    Cart/                          # /cart
    RepeatOrder/                   # /orders/:id/repeat: старе замовлення знову в кошик
    CartLink/                      # /order?items=2:28,7:3: готовий список товарів за посиланням від AI-помічника
    │                              # Кнопка "Оформити" disabled коли cart.totalPrice < min_order_amount з settings
    │                              # Показує "Мінімальна сума замовлення X грн" червоним при порушенні
    Catalog/                       # /catalog
                                   # Ряд підкатегорій з'являється під вибраною категорією. Категорії й підкатегорії
                                   # без товарів не показуються, з'являться самі з першим товаром
    Checkout/                      # /checkout. Після невдалої перевірки фокус іде на перше поле з помилкою
    │                              # Submit disabled коли finalTotal (після знижок) < min_order_amount з settings
    │                              # Показує кількість днів виробництва (production_days) під кнопкою
    Contacts/                      # /contacts
    ConstructorHub/                 # /constructor
    Events/                        # /events
    GuestOrders/                   # /orders/guest
    Home/                          # /
    NotFound/                      # *
    OrderDetail/                   # /orders/:id
    VerifyEmail/                   # /verify-email?token= — підтвердження email (AuthLayout, як вхід і паролі)
    Draft/                         # /draft/:token: покупець перевіряє замовлення від AI-помічника, виправляє (DraftEdit) і підтверджує
    OrderSuccess/                  # /order-success
    ProductPage/                   # /catalog/:id
    Promotions/                    # /promotions — Акції + Мої промокоди + Завдання
    │                              # Акції й промокоди як купони, завдання з прогресом і нагородою
    │                              # phone у Account.tsx: .replace(/\s/g, '') перед save (formatPhone додає пробіли для UI)
    BadgeConstructor/              # /constructor/badge
    │                              # form: BadgeState (sizeId, photoUrl, photoTransform, topText, bottomText,
    │                              # textColorId, fontSlug, fontSize, comment)
    │                              # loadedFromDesign ref — запобігає перезапису налаштувань API-дефолтами
    │                              # при відкритті через saved designs (consumePendingBadgeDesign)
    │                              # topText/bottomText: maxLength з settings (badge_max_top_text_length / badge_max_bottom_text_length)
    CertificateConstructor/        # /constructor/certificate
    │                              # form: CertificateState (templateId, paperTypeId, orientation, title, bodyText, ...)
    │                              # loadedFromDesign ref — аналог loadedFromDesign для грамот
    │                              # Завантажує шаблони, типи паперу, шрифти через API
    │                              # Парсить layoutJson шаблону → передає CertificateOrientationLayout до CertificateEditorPreview
    │                              # hasSecondSigner/hasAdditionalText з шаблону — контролює видимість полів
    │                              # Кнопки "Зберегти" + "Додати до кошика"
    │                              # bodyText: maxLength з settings (certificate_max_body_length)
    RibbonConstructor/             # /constructor/ribbon
    │                              # mainText/school: maxLength з settings (ribbon_max_text_length / ribbon_max_school_length)

  components/
    layout/
      Navbar.tsx / Navbar.css
      Footer.tsx / Footer.css  # observer(); читає контакти з settings store (contact_phone, contact_email тощо)
      │                        # toTelHref/toViberHref/toTelegramHref helpers; містить Шкільні свята, Акції, Контакти
    cart/          # CartLine (рядок кошика з картинкою), PriceBreakdown
    chat/          # ChatWidget
    constructor/   # ConstructorHead, ConstructorWork, ConstructorTotal: спільні для трьох конструкторів
    form/          # Field, Choice
    order/         # OrderCard, OrderTape (шлях замовлення), OrderTotal
    ui/
      BadgeEditorPreview.tsx  # Canvas-превью значка з drag/zoom; onTransformChange prop
      ProductPicture.tsx      # Фото товару або малюнок, коли фото немає
      Gallery.tsx             # Усі фото на сторінці товару, збільшення на весь екран
      Pages.tsx               # Посилання на сторінки списку
      PeakSeasonBanner.tsx  # observer(); читає peak_season_mode (bool) + peak_season_banner_text з settings
      │                     # Рендерить жовтий банер тільки якщо active=true і text непорожній
      │                     # Розміщений на: Catalog, ProductPage, ConstructorHub, RibbonConstructor,
      │                     #   BadgeConstructor, CertificateConstructor, Cart, Checkout, одразу під меню
      CertificateEditorPreview.tsx  # Canvas-превью грамоти (useCallback draw, useEffect для image + resize)
      │                             # Props: templateUrl, nativeOrientation, orientation, layout, title, bodyText,
      │                             # organization, year, signerName, signerTitle, signer2Name?, signer2Title?,
      │                             # additionalText?, fontFamily, previewName
      │                             # Ротація: needsRotation = orientation !== nativeOrientation (90° CW або CCW)
      │                             # drawWithLayout: кожна зона кліпується ctx.clip() — текст не виходить за межі
      │                             # Декоративні лінії (title underline, signer lines) — окремий save/restore БЕЗ clip
      │                             # drawWithFallback: золота рамка + хардкод Y-позицій (коли layout=null)

  stores/
    RootStore.ts
    AuthStore.ts    # auth, refresh tokens, saved designs (id: number|string — string для optimistic temp IDs)
    │               # AuthUser та AuthResponseDto мають isEmailVerified: boolean (?? false fallback)
    │               # loginWithGoogle(accessToken) → POST /api/v1/auth/google { accessToken }
    │               # SavedBadgeDesign { id, designName, savedAt, state: BadgeState }
    │               # savedBadgeDesigns[], pendingBadgeDesign — аналог savedDesigns/pendingDesign для значків
    │               # loadBadgeDesign(design) → pendingBadgeDesign; consumePendingBadgeDesign() → повертає і очищує
    │               # saveBadgeDesign, removeBadgeDesign — оптимістичні оновлення + API sync
    │               # SavedCertificateDesign { id, designName, savedAt, state: CertificateState }
    │               # savedCertificateDesigns[], pendingCertificateDesign
    │               # saveCertificateDesign, removeCertificateDesign, loadCertificateDesign, consumePendingCertificateDesign
    CartStore.ts    # localStorage + синхронізація з /api/v1/cart/state для залогінених (sync/save)
    │               # refreshPrices() → POST /api/v1/orders/quote; ціну замовлення рахує бекенд
    │               #  productId: number|null (null для кастомних стрічок/значків)
    │               # CertificateCustomization: templateId/Name, paperTypeId/Name, orientation, title, bodyText,
    │               #   organization, year, signerName/Title, signer2Name/Title, additionalText, fontId/Family, comment, namesCount
    SettingsStore.ts  # MobX store для налаштувань магазину; завантажується при старті App
    │                 # load() → GET /api/v1/settings → Record<string,string>
    │                 # get(key, fallback): string; getNumber(key, fallback): number; getBool(key, fallback): boolean
    │                 # Доступний через useRootStore().settings в будь-якому observer-компоненті
    ToastStore.ts

  api/
    client.ts       # VITE_API_URL; перехоплює 401 → auto-refresh → retry; dispatch auth:session-expired при невдачі
    token.ts        # getToken/setToken/getRefreshToken/setRefreshToken (localStorage)
    guest.ts        # getGuestToken (UUID), getGuestOrders, claimGuestOrders
    orders.ts       # createOrder, getUserOrders, getOrder
    products.ts     # getProducts, getProduct
    categories.ts   # getProductCategories() → GET /api/v1/product-categories (ProductCategoryResponse[])
    designs.ts             # fetchDesigns, createDesign, updateDesign, deleteDesign
    badge-designs.ts       # fetchBadgeDesigns, createBadgeDesign, updateBadgeDesign, deleteBadgeDesign → /api/v1/badge-designs
    badge-sizes.ts         # getBadgeSizes() → BadgeSizeResponse[] (id, name, priceModifier)
    badge-images.ts        # getBadgeImages() → BadgeImageResponse[] (id, name, imageUrl)
    badge-text-colors.ts   # getBadgeTextColors() → BadgeTextColorResponse[] (id, name, hex, priceModifier)
    badge-fonts.ts         # getBadgeFonts() → BadgeFontResponse[] (id, name, slug, fontFamily)
    badge-text-sizes.ts    # getBadgeTextSizes() → BadgeTextSizeResponse[] (value, label)
    certificate-templates.ts  # getCertificateTemplates() → CertificateTemplateResponse[] (з layoutJson, nativeOrientation, hasSecondSigner, hasAdditionalText)
    certificate-paper-types.ts # getCertificatePaperTypes()
    certificate-fonts.ts      # getCertificateFonts()
    certificate-designs.ts    # fetchCertificateDesigns, createCertificateDesign, updateCertificateDesign, deleteCertificateDesign
    settings.ts            # getPublicSettings() → GET /api/v1/settings → Record<string,string>
    promotions.ts          # getPromotions, getMyPromoCards, activatePromoCode, calculateDiscount
    │                      # CartItemForDiscount: { productId?, qty, unitPrice } — unitPrice = cartItemTotal(i)/i.qty
    tasks.ts               # getTasks() → GET /api/v1/tasks; PublicTaskResponse (з userProgress?, isCompleted)
    ribbon-print-types.ts  # getRibbonPrintTypes() → GET /api/v1/ribbon-print-types
    ribbon-emblems.ts      # getRibbonEmblems() → GET /api/v1/ribbon-emblems
    constructor-rules.ts   # getConstructorRules() → GET /api/v1/constructor/rules → ConstructorRulesResponse
    types.ts               # Shared API types (RibbonPrintTypeResponse, RibbonEmblemResponse з svgUrlLeft/svgUrlRight,
                           # ConstructorIncompatibilityResponse, ConstructorForcedTextResponse, ConstructorRulesResponse)

  constants/
    nav.ts
    products.ts     # Мок-дані (замінені реальним API)
    ribbonRules.ts  # RibbonState, типи конструктора; PRINT_TYPES/MATERIALS/FONTS — статичні fallback значення
                    # НЕ містить disabled/isOptionDisabled логіки — правила беруться з API (constructor-rules)
    badgeData.ts    # BadgeState { sizeId, photoUrl, photoTransform, topText, bottomText, textColorId, fontSlug,
                    #   fontSize, comment }, DEFAULT_BADGE_STATE, BADGE_BASE_PRICE, BADGE_NAMED_EXTRA
    certificateData.ts  # CertificateState, DEFAULT_CERTIFICATE_STATE, CERTIFICATE_TITLES, CertificateOrientation
                        # CANVAS_LANDSCAPE = {w:640,h:453}, CANVAS_PORTRAIT = {w:453,h:640}

  hooks/
    useScrollAnimation.ts

  types/
    nav.ts
    product.ts      # Product тепер має categoryId/categoryName/subcategoryId?/subcategoryName? (замість enum Category)

  assets/
    hero.png
```

---

## Управління станом (MobX)

- `makeAutoObservable` в конструкторах
- Стори через React Context (`RootStore`), не імпортувати напряму в компоненти
- Локальний UI стан — `useState`

**SavedDesign.id** в `AuthStore.ts` має тип `number | string` — `string` тільки для тимчасових optimistic update ID (до синхронізації з сервером).

---

## API

- Base URL: `VITE_API_URL` (prod: `https://api.vypusk.com.ua`)
- `VITE_GOOGLE_CLIENT_ID` — OAuth 2.0 Client ID з Google Cloud Console (для GoogleOAuthProvider)
- Всі виклики через `src/api/` — ніколи напряму в компонентах
- `client.ts` auto-refresh при 401; при невдачі — `auth:session-expired` → AuthStore скидає стан
- Гостьові сесії: `guestToken` UUID генерується в `api/guest.ts`, зберігається в localStorage

---

## Account — збережені дизайни

Вкладка "Дизайни" показує три типи дизайнів:
1. **Стрічки** — `auth.savedDesigns` → DesignRibbon на килимку («Відкрити», «Додати в кошик», «Видалити» з підтвердженням)
2. **Значки** — `auth.savedBadgeDesigns` → BadgeEditorPreview canvas (клік "Відкрити")
3. **Грамоти** — `auth.savedCertificateDesigns` → CertificateEditorPreview canvas з `templateUrl=null, layout=null` (fallback рендер з золотою рамкою)
   - Кнопка "Відкрити": `auth.loadCertificateDesign(design)` + navigate('/constructor/certificate')
   - Кнопка видалення: `auth.removeCertificateDesign(design.id)`
- Empty state показується лише якщо всі три масиви порожні

## Конструктор грамот (CertificateConstructor)

- `CertificateState` зберігає тільки IDs (`templateId`, `paperTypeId`, `fontId`), не назви та URL
- При завантаженні: `getCertificateTemplates()`, `getCertificatePaperTypes()`, `getCertificateFonts()` — завантажуються паралельно
- `parsedLayout = JSON.parse(template.layoutJson)[orientation]` → передається до `CertificateEditorPreview` як `layout` prop
- `activeLayout` залежить від вибраної орієнтації; якщо шаблон змінено → layout оновлюється
- `hasSecondSigner/hasAdditionalText` з шаблону → контролює видимість додаткових полів вводу
- `loadedFromDesign` ref — запобігає перезапису API-дефолтами при відкритті через `consumePendingCertificateDesign()`
- Cart item: `certificateCustomization` з усіма параметрами включно з `fontFamily` (resolved з fontId)

## Конструктор значків (BadgeConstructor)

- `BadgeState` зберігає `textColorId` та `fontSlug` (не hex/fontFamily) — resolved значення є тільки в компоненті
- `loadedFromDesign` ref (useRef(false)) — виставляється при `consumePendingBadgeDesign()` на mount; всі API-fetch callback пропускають setForm defaults якщо `loadedFromDesign.current === true`. Без цього API defaults перезаписували б збережений дизайн.
- Cart item: `badgeCustomization` об'єкт (sizeLabel, topText, bottomText, photoUrl, textColorHex, fontSize, fontSlug, namesCount, namesTextPosition, designName)
- Імена для значків і грамот вписують просто на сторінці (`NamesTextarea`)

## Конструктор стрічок (RibbonConstructor)

**Паттерн статичного fallback**: UI стан ініціалізується зі статичних констант (`PRINT_TYPES`, `COLORS` і т.д. з `ribbonRules.ts`), замінюється реальними даними API після завантаження.

**API стани конструктора:**
- `apiFonts` — завантажуються з `/api/v1/ribbon-fonts`; `fontFamily` передається напряму до превью
- `apiPrintTypes` — завантажуються з `/api/v1/ribbon-print-types`
- `apiEmblems` — завантажуються з `/api/v1/ribbon-emblems`; mapуються до `EmblemEntry[]` для превью
- `rules` — завантажуються з `/api/v1/constructor/rules` → `ConstructorRulesResponse`

**Система динамічних правил** (замінила хардкодовані `disabled` функції):
- `getFieldValue(state, type)` — маппінг типу поля до значення стану; emblem: `sortOrder → slug` через `apiEmblems`
- `getOptionStatus(type, slug)` — перевіряє несумісності в обидва боки; повертає `{ disabled, warning, message }`
- `forceSelect(type, slug)` — примусово вмикає опцію і вирішує конфлікти: `applyField → resolveConflicts → applyForcedTexts`
- `resolveConflicts(state, chosen)` — вибране покупцем лишається, решта поступається: поле отримує перший варіант без конфліктів, і так далі, доки не виконано всі правила. Та сама логіка в боті (`_settle` у `ribbon.py`)
- `repair` — раз після завантаження: дизайн, зроблений раніше, може мати вимкнений тип друку чи колір, якого в 3Д вже немає. Таке замінюється, про збережений дизайн покупцю каже сповіщення. «Додати в кошик» на збереженому дизайні з вимкненим типом друку відкриває конструктор
- `applyForcedTexts(state)` — якщо правило forcedText застосовується до `mainText`, скидає до першого дозволеного значення
- **emblemKey = sortOrder**: ідентифікатор емблеми в стані — `sortOrder` (число), slug використовується тільки для порівняння з правилами
- **Force-select UX**: клік на задізейблену кнопку вмикає її і автоматично перемикає конфліктні поля; `mainText` може стати `<Select>` якщо діє forcedText-правило

**RibbonEditorPreview** (`src/components/ui/RibbonEditorPreview.tsx`):
- `fontFamily?: string` — передається напряму (пріоритет над `getFontFamily(font)` lookup)
- `emblems?: EmblemEntry[]` — масив `{ sortOrder, svgUrlLeft, svgUrlRight }`
- `EmblemFromUrl` — компонент що завантажує SVG через `fetch`, кешує в `_svgCache`, інжектує через `ref.current.innerHTML` (обхід обмеження React на `dangerouslySetInnerHTML` в SVG)
- Auto-scaling: парсить `viewBox` → `scale = min(48/vbW, 52/vbH)` → центрує через `translate(tx, ty) scale(scale)`
- Права емблема є, якщо має файл. Звичайна віддзеркалюється. Емблема 3Д-друку (`EMBLEM_3D`, номер 5) має дві різні картинки, ширші за інші (`EMBLEM_3D_LEFT`, `EMBLEM_3D_RIGHT` у `ribbonLayout.ts`), свої кольори й тінь, а напис білий край. Ті самі числа в адмінці, боті й Corel
- Стрічка без `emblemKey` (каталог, «Про нас», 404 та інші) має «Дзвоник із квітами» (`DEFAULT_EMBLEM`, номер 6), файл дає `useDefaultEmblem`. Малюнки в `EmblemShape` лише для старих замовлень
- Шрифти `public/fonts` (Vypusk Script, Vypusk Script Bold і Vypusk Swash із завитками на великих літерах): каліграфічні, схожі на шрифти майстерні, у Google Fonts таких з українськими літерами немає. Літери з Russkopis (X11), цифри з Pinyon Script і Bodoni Moda (OFL), ліцензія лежить поруч. Ними користуються ще адмінка й бот, адреси не міняти
- `font-synthesis: none` у стрічки: шрифт без жирних чи похилих літер малюється таким, яким його надрукують

---

## Нова Пошта в оформленні

`components/delivery/NovaPoshtaFields.tsx`: пошук міста й відділення через наш бекенд (`api/nova-poshta.ts`). Якщо НП недоступна, поля стають звичайними, щоб замовлення можна було оформити.

`pages/Checkout/DeliveryPrice.tsx`: орієнтовна вартість доставки й переказу для вибраного відділення. Якщо ціна недоступна, блок не показується.

**Чат** (`stores/ChatStore.ts`): вхід діє 15 хвилин, тому перед кожним під'єднанням спершу йде REST-запит, який оновлює токен. Після обриву `start()` під'єднується знову, входить у розмову і довантажує пропущене. Телефони форматує `utils/phone.ts`.

**Файли в чаті** (`components/chat/ChatFile.tsx`, `chatFiles.ts`): скріпка або вставка з буфера, до 10 файлів по 10 МБ, список типів той самий, що в адмінці й у `ChatFile.cs` бекенду. Файл віддає лише API з токеном, тому він завантажується запитом і показується через `blob:`; фото вантажаться, коли їх видно.

**Заголовки й описи сторінок**: `constants/pageMeta.ts` (нова сторінка = новий рядок), назву товару ставить `usePageMeta`. Месенджери не виконують JS і бачать лише значення з `index.html`. Адресу картинки `public/og-image.png` підставляє `vite.config.js` з основного домену Vercel. Іконка сайту (емблема магазину, літера V із зіркою): малюнок у `public/favicon.svg`, а `favicon.ico` (16, 32, 48), `favicon-192.png`, `apple-touch-icon.png` (синій квадрат без прозорості: телефон закруглює сам) і `logo.png` (логотип для пошуковиків у `structuredData.ts`) зроблені з нього, міняти всі разом. У розмірі 16 літера суцільна, бо контур зливається. Без потреби не міняти: Google оновлює іконку в пошуку днями або тижнями. Після заміни збільшити `?v=` в `index.html`, інакше браузери довго показують стару.

**Готовий HTML сторінок**: публічні сторінки віддає функція Vercel `api/render.js` (кеш 10 хв): `src/entry-server.tsx` бере дані з API за списком `src/ssr/pageData.ts`, малює `App` і додає заголовок, опис і блок JSON `#initial-data`. Браузер починає з цих даних (`initialData(шлях)` у `useState`), потім оновлює їх з API. Якщо API недоступний, іде порожня сторінка `app.html`, як раніше. Нова публічна сторінка: рядок у `pageData.ts`, `pageMeta.ts`, `vercel.json` і `PAGES` карти сайту. Код, що виконується під час рендеру, не може звертатися до `window` чи `document`.

**Строки й безкоштовна доставка** беруться з налаштувань через `utils/shopTerms.ts`, у коді цифр не писати. Строк це рядок «1–5» (`production_days_from`–`production_days`) або одне число в сезон, те саме правило в `CustomerNotifier.ProductionDays` бекенду й у `api/googleProducts.js`. У текстах з адмінки (інфосторінки, «Про нас») працює `{{ключ}}` будь-якого публічного налаштування, ціна за кілька штук: `{{price_ribbon_named_bulk*25}}`.

**Повернення та обмін** (`/returns`): звичайна інфосторінка, її адресу вказано в Google Merchant Center, не змінювати.

**Питання та відповіді** (`/faq`): звичайна інфосторінка, текст в адмінці. З кожного `### Питання` сервер робить розмітку FAQPage (`faqItems` у `ssr/structuredData.ts`).

**Характеристики товару**: приходять з бекенду (`attributes` товару), заповнюються в адмінці. Сторінка товару, розмітка (`additionalProperty`, а матеріал, колір, розмір ще й власними полями, `KNOWN_ATTRIBUTES`) і `llms.txt` беруть їх звідти, загальних на категорію в коді немає.

**Розмітка JSON-LD**: `src/ssr/structuredData.ts` (магазин, товар, хлібні крихти, запитання), додає `entry-server.tsx`. Дані мають збігатися з тим, що видно на сторінці.

**Оплата й доставка при оформленні**: способи оплати приходять з API (`prepay-50`, `prepay-100`; `cod` вимкнений, але підтримується). Підказки про передоплату: `paymentNote`, безкоштовна доставка: `isDeliveryFree` (те саме правило, що в `OrderService` на бекенді). Кольори й кроки статусів: `utils/orderStatus.ts`, самі статуси з API.

**Реквізити для оплати**: `components/ui/PaymentRequisites.tsx` (після оформлення, у замовленні, у замовленнях гостя), дані з налаштувань `payment_*`. Зникають, коли передоплату записано в адмінці.

**Відстеження посилки**: `utils/delivery.ts` (`trackingUrl`, `deliveryAddress`) для Нової Пошти й Укрпошти, у замовленні й замовленнях гостя.

**Самовивіз** (`PICKUP` в `utils/delivery.ts`): полів доставки немає, замість «Відправлено» й «Доставлено» пишемо «Можна забирати» й «Отримано» (`statusName`), «Накладний платіж» стає «Оплата при отриманні» (`paymentLabel`). Адресу й години сервер дає в `delivery.warehouse` підтвердженого замовлення.

**Ціни стрічок**: `constants/ribbonPrice.ts` (ціни за кількістю, `tiers` у рядку кошика; кількість рахується разом по всіх стрічках замовлення з однієї тканини: `ribbonsOf` у `CartStore.ts`, тому `unitPrice` і `cartItemTotal` беруть ще й увесь список) бере числа з налаштувань `price_*`; ті самі правила в `RibbonPrices.cs` бекенду: готова стрічка без імені завжди коштує свою ціну, з іменем більшу з двох: свою або іменної. Виняток: стрічка рівно за ціною іменної (100 атлас, 175 сатин) сама і є звичайною іменною, для неї діє й гуртова ціна. Імена додають лише до товарів з `takesNames`. Накладний платіж показуємо, лише коли в кошику немає імен (`hasNames`).

**Кабінет покупця**: вкладка «Огляд» показує поточні замовлення, решту до сплати й номер посилки. Склад замовлення з іменами (`order.contents`) сервер віддає лише для одного замовлення, не для списку; показує його `components/order/OrderedItem.tsx`, той самий, що й на сторінці чернетки. Купони й завдання (`components/promo/`) спільні для «Знижки» і `/promotions`.

**Замовити ще раз** (`pages/RepeatOrder`): товари беруться з `order.contents`, ціни рахує `POST /orders/quote`, старих цін не показуємо. Чого вже немає в продажу, у кошик не потрапляє. Якщо речей було стільки, скільки імен, кількість іде за новим списком імен.

**«Стежити в Telegram»** (`components/order/TelegramInvite.tsx`): після оформлення й на сторінці чернетки. Гість під'єднує лише це замовлення (токен замовлення), покупець з акаунтом увесь акаунт. Посилання оновлюється кожні 9 хвилин і коли людина повертається на вкладку. Без бота блоку немає. Назву кнопки згадує бот.

**Telegram у профілі** (`pages/Account/TelegramForm.tsx`): покупець під'єднує бота магазину (проект `vypusknyk-plus-bot`), далі в Telegram приходять новини про замовлення й відповіді менеджера з того самого чату. Посилання діє 10 хвилин, підтверджують у боті, тому стан оновлюється, коли людина повертається на вкладку. Поки бот не налаштований на сервері (`isAvailable: false`), блоку немає. На `/account?tab=profile` веде кнопка в боті. Посилання на бота в підвалі, контактах і `llms.txt` беруть назву з `settings.get('telegram_bot')`: її віддає сервер, лише коли бот увімкнений. `social_telegram` це інше: особистий чат за номером телефону.

**Збережена доставка** (`api/account.ts`, `components/delivery/`): одна форма для оформлення й профілю. Поки покупець нічого не зберіг, сервер віддає доставку минулого замовлення. Те, що людина вже ввела в оформленні, підстановка не замінює.

**Зміна пароля** потребує поточного й закриває сесії на інших пристроях. В акаунтів Google пароля немає (`user.hasPassword`), там текст замість форми.

**Посилання на готовий список** (`/order?items=КОД:КІЛЬКІСТЬ,…&utm_source=chatgpt`): розбирає `utils/cartLink.ts`, формат описано для помічників у `llms.txt` (`api/llms.js`), міняти разом. У кошик нічого не потрапляє без кнопки, бо чати самі відкривають посилання. Сторінка рендериться на сервері з цінами й помилками, щоб помічник міг перевірити своє посилання, і закрита від пошуку (`noindex`). `robots.txt` її не закриває навмисно.

**Сторінки під запити в Google** (`/catalog/strichky-vypusknyk` та інші, `constants/landings.ts`, `pages/Landing`): група товарів каталогу з власною адресою, текстом і питаннями. Нова сторінка: запис у `LANDINGS` і рядок у `LANDINGS` файла `api/_shop.js` (карта сайту, `llms.txt`), маршрут з'явиться сам. Адресу потім не міняти. У тексті працюють `{{налаштування}}` і `{{from}}` (найнижча ціна на сторінці), цін і термінів руками не писати. Писати лише те, що правда для товарів групи: звіряти з характеристиками. Раз на рік разом із товарами змінити `YEAR`. `/catalog/:щось` рендериться на сервері, невідома адреса дає 404. Посилання на ці сторінки: під каталогом, на головній (`LandingLinks`) і в хлібних крихтах товару (`landingOf`).

**Карта сайту**: `/sitemap.xml` віддає функція Vercel `api/sitemap.js`: сталі сторінки зі списку `PAGES` (нову публічну сторінку додати туди) і товари з API, кеш 1 година. `robots.txt` створює `vite.config.js` під час збірки, особисті сторінки в ньому закриті. `/llms.txt` віддає функція `api/llms.js`: опис магазину для AI-помічників, усі товари з кодами, цінами й готовими посиланнями, адреса MCP-сервера (`/mcp` бекенду), кеш 1 година. Усе потрібне тримати в одному файлі: чати часто відкривають лише ту сторінку, яку назвала людина, і до каталогу не доходять.

**Товари для Google** (Merchant Center): `/google-products.xml` (`api/googleProducts.js`, кеш 1 година) Google забирає сам раз на день. Ціна й наявність мають збігатися зі сторінкою товару та її розміткою (`structuredData.ts`), інакше Google відхилить товар. Товари без фото не потрапляють. Фото йде через `/photo/ID/ФАЙЛ.jpg` (`api/photo.js`, бібліотека `sharp`): до вузьких додаються білі поля, бо з 31.01.2027 Google бере лише від 500×500. Марка «Випускник+» лише в категорій, які магазин робить сам (`OWN_CATEGORIES`). Рекламуються лише стрічки з фольгою: решта (3Д, плівка, кольоровий друк) має `excluded_destination` `Shopping_ads` і лишається в безкоштовних показах. Доставка й повернення задаються в Merchant Center.

**Звідки прийшов покупець**: `utils/channel.ts` надсилає одне слово (google, chatgpt, instagram…) раз за відвідування і додає його до замовлення (`channel`, пам'ятає 30 днів). Береться з `utm_source` у посиланні або з адреси попереднього сайту. Для реклами й дописів давати посилання з `?utm_source=instagram`. Реклама Google мітки не потребує: Google сам додає `gclid`, тоді канал `google_ads`, а код натискання йде в замовлення окремо (`adClick`, теж 30 днів). Там само `countStep`: як далеко зайшло відвідування (відкрили товар або конструктор, кошик, оформлення, замовлення), кожен крок раз за відвідування, пропущені попередні кроки дораховуються. Список кроків той самий у `VisitStep` бекенду й `metrics.ts` адмінки. Новий канал додати і в `VisitChannel` бекенду, і в `metrics.ts` адмінки.

**Іменна стрічка**: 50 + 20 (додатковий напис) + 20 (ім'я) = 90 грн. Конструктор, кошик і бекенд рахують однаково.

---

**Перевірка на робота** (`components/form/useHumanCheck.tsx`): Cloudflare Turnstile на вході, реєстрації й «Забули пароль». Зазвичай покупець її не бачить. Працює лише на `vypusk.com.ua`, на localhost токен порожній. Секретний ключ на сервері (`TURNSTILE_SECRET_KEY`), віджет у Cloudflare → Turnstile.

**Заголовки безпеки** (CSP та інші) у `vercel.json`. Нова зовнішня адреса (шрифт, скрипт, картинки, віджет) або новий домен API не запрацює, доки її не додати в CSP. Вбудовані скрипти заборонені, дані для сторінки передаються лише блоком `application/json`.

## Відновлення пароля

`/forgot-password` → лист → `/reset-password?token=` (`src/pages/PasswordReset/`).

---

## Деплой

- **Фронт**: Vercel, `https://vypusk.com.ua`, автодеплой при push до main. `www` і стара адреса `vypusknyk-plus-fronend.vercel.app` перенаправляють сюди (`vercel.json`)
- **Бек**: Contabo VPS `75.119.152.4`, Docker Compose, HTTPS через Nginx, `https://api.vypusk.com.ua`. Стара адреса API `75.119.152.4.sslip.io` вимкнена 30.12.2026 (відповідь 410), nginx лише перенаправляє з неї `/storage/` на новий домен, для старих посилань на картинки. Тому вона лишається в `img-src` CSP: у кошиках покупців можуть бути старі посилання
- **Репо фронту**: `https://github.com/Stepll/vypusknyk-plus-fronend`
- **Репо беку**: `https://github.com/Stepll/vypusknyk-plus-backend`
- **Адмінка**: `https://github.com/Stepll/vypusknyk-plus-admin` (окремий Vercel проект)

---

## TODO

- [ ] Домен: купити домен, прив'язати до `75.119.152.4`, оновити `VITE_API_URL` на Vercel
- [ ] Зображення продуктів: завантажити реальні фото через адмінку (MinIO)
