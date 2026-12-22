export const accountCopy = {
  ru: {
    login: 'Войти', register: 'Регистрация', profile: 'Личный кабинет', loginTitle: 'Вход в аккаунт',
    loginText: 'Войдите, чтобы бронировать отели и управлять поездками.',
    registerText: 'Создайте аккаунт, чтобы сохранять отели и бронирования.',
    name: 'Имя', email: 'Email', password: 'Пароль', repeat: 'Повторите пароль', signUp: 'Создать аккаунт',
    mismatch: 'Пароли не совпадают.',
    wrongCredentials: 'Проверьте email и пароль.', duplicate: 'Аккаунт с таким email уже существует.',
    invalid: 'Проверьте данные формы.', error: 'Сервис аккаунтов сейчас недоступен. Попробуйте ещё раз.',
    logout: 'Выйти', bookings: 'Мои бронирования', favorites: 'Избранное', empty: 'В избранном пока нет отелей.',
    catalog: 'Перейти в каталог', loading: 'Загрузка аккаунта…', working: 'Подождите…',
    loginToBook: 'Войдите, чтобы забронировать отель.', saveHotel: 'В избранное', removeHotel: 'Убрать из избранного',
    loginToSave: 'Войдите, чтобы добавить в избранное',
    passwordHelp: 'Не менее 8 символов.',
  },
  en: {
    login: 'Sign in', register: 'Register', profile: 'My account', loginTitle: 'Sign in to your account',
    loginText: 'Sign in to book hotels and manage your trips.',
    registerText: 'Create an account to save hotels and bookings.',
    name: 'Name', email: 'Email', password: 'Password', repeat: 'Confirm password', signUp: 'Create account',
    mismatch: 'Passwords do not match.',
    wrongCredentials: 'Check your email and password.', duplicate: 'This email is already registered.',
    invalid: 'Check the details you entered.', error: 'Account services are unavailable right now. Try again.',
    logout: 'Sign out', bookings: 'My bookings', favorites: 'Favorites', empty: 'You haven’t saved any hotels yet.',
    catalog: 'Browse hotels', loading: 'Loading your account…', working: 'Please wait…',
    loginToBook: 'Sign in to book this hotel.', saveHotel: 'Save hotel', removeHotel: 'Remove from favorites',
    loginToSave: 'Sign in to save this hotel',
    passwordHelp: 'At least 8 characters.',
  },
}

export type SessionChange = () => Promise<unknown>
