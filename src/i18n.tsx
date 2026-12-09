import { createContext, useContext, useState, type ReactNode } from 'react';

export type Language = 'en' | 'uk';

const translations = {
  en: {
    appSubtitle: 'Family Daily Task Game',
    newFamily: 'New Family',
    child: 'Child',
    parent: 'Parent',
    level: 'Level',
    parentsLabel: 'Parents',
    availablePoints: 'Available Points',
    completedToday: 'Completed Today',
    waitingApproval: 'Waiting Approval',
    questBoard: 'Quest Board',
    completedHistory: 'Completed History',
    suggestExtraTask: 'Suggest Extra Task',
    newTask: 'New Task',
    newCategory: 'New Category',
    newReward: 'New Reward',
    tasksWaitingConfirmation: 'Tasks Waiting for Confirmation',
    childSuggestions: "Child's Task Suggestions",
    yourSuggestionsWaiting: 'Your Suggested Tasks Waiting for Parents',
    confirm: 'Confirm',
    returnBtn: 'Return',
    estimateApprove: 'Estimate & Approve',
    decline: 'Decline',
    backlog: 'Backlog',
    inProgress: 'In Progress',
    done: 'Done',
    rewards: 'Rewards',
    emptyBacklog: 'No quests in backlog!',
    emptyInProgress: 'Start a quest from Backlog!',
    emptyDone: 'Completed quests appear here!',
    loading: 'Loading QuestBoard...',
    pts: 'pts',
    bonus: 'bonus',
    bonusTooltip: 'Early-bird bonus before deadline',
    daily: 'Daily',
    oneTime: 'One-time',
    due: 'Due',
    waitingParent: 'Waiting for parent',
    confirmed: 'Confirmed',
    bonusAwarded: '(+Bonus!)',
    startQuest: 'Start Quest',
    markDone: 'Mark Done',
    confirmAward: 'Confirm & Award',
    sendBack: 'Send Back',
    backToInProgress: 'Back to In Progress',
    deleteTask: 'Delete task',
    add: 'Add',
    noRewardsParent: 'No rewards yet. Add a fun reward to motivate quests!',
    noRewardsChild: 'No rewards yet. Ask your parents to add rewards!',
    deleteReward: 'Delete reward',
    progress: 'Progress',
    claimReward: 'Claim Reward!',
    needMorePts: 'Need {n} more pts',
    emptyHistory: 'No completed tasks or claimed rewards yet. Complete a quest to start your history!',
    today: 'Today',
    includesBonus: 'Includes +{n} early-bird bonus!',
    // Family modal
    createFamilyTitle: 'Create New Family Group',
    familyName: 'Family Name',
    familyNamePlaceholder: 'e.g., The Rocket Family',
    parent1Name: 'Parent 1 Name',
    parent1Placeholder: 'e.g., Mom / Elena',
    addSecondParent: 'Add a 2nd Parent',
    parent2Placeholder: 'e.g., Dad / Mark',
    childName: 'Child Name',
    childNamePlaceholder: 'e.g., Maya',
    childAvatar: 'Child Avatar',
    parentPinLabel: 'Parent PIN (optional, protects Parent Dashboard)',
    parentPinPlaceholder: 'Leave blank for no PIN',
    cancel: 'Cancel',
    creating: 'Creating...',
    createFamilyBtn: 'Create Family',
    familyRequiredErr: 'Please fill in family name, at least 1 parent, and the child name.',
    // Pin modal
    parentAccess: 'Parent Access',
    pinPrompt: 'Enter the Parent PIN for {name} to open the Parent Dashboard.',
    pinLabel: 'PIN',
    pinPlaceholder: 'Enter PIN (demo: 1234)',
    pinIncorrect: 'Incorrect PIN. (Tip: demo family PIN is 1234)',
    pinError: 'Could not verify PIN.',
    checking: 'Checking...',
    unlock: 'Unlock',
    // Parent modals
    createQuestTitle: 'Create New Quest',
    questTitle: 'Quest Title',
    questTitlePlaceholder: 'e.g., Practice multiplication tables',
    description: 'Description',
    questDescPlaceholder: 'Details or tips for completing this quest...',
    category: 'Category',
    frequency: 'Frequency',
    oneTimeTask: 'One-time Task',
    dailyTask: 'Day-by-day (Daily)',
    rewardPoints: 'Reward Points',
    earlyBirdBonus: 'Early-Bird Bonus Points',
    deadlineOptional: 'Deadline (optional — finish before deadline for bonus!)',
    createQuestBtn: 'Create Quest',
    newCategoryTitle: 'New Task Category',
    categoryName: 'Category Name',
    categoryPlaceholder: 'e.g., Music, Reading, Art',
    emojiIcon: 'Emoji Icon',
    badgeColor: 'Badge Color',
    adding: 'Adding...',
    addCategoryBtn: 'Add Category',
    createRewardTitle: 'Create New Reward',
    rewardTitle: 'Reward Title',
    rewardPlaceholder: 'e.g., Pick Dinner Menu',
    rewardDescPlaceholder: 'What does the child get?',
    pointCost: 'Point Cost',
    addRewardBtn: 'Add Reward',
    approveSuggestionTitle: 'Approve & Estimate Task',
    estimatedPoints: 'Estimated Points',
    earlyBirdShort: 'Early-Bird Bonus',
    deadlineShort: 'Deadline (optional)',
    approving: 'Approving...',
    approveToBacklog: 'Approve to Backlog',
    // Suggest modal
    suggestTitle: 'Suggest Extra Quest',
    suggestIntro: 'Want to earn extra points? Suggest a task for your parents to approve and estimate!',
    whatToDo: 'What do you want to do?',
    suggestPlaceholder: 'e.g., Organize the bookshelf',
    detailsOptional: 'Details (optional)',
    suggestDescPlaceholder: "Tell your parents how you'll do it...",
    sending: 'Sending...',
    sendToParents: 'Send to Parents',
    // Toasts
    toastParentUnlocked: 'Parent Dashboard unlocked!',
    toastWelcome: 'Welcome, {name}!',
    toastMovedDone: 'Quest moved to Done! Waiting for parent confirmation.',
    toastAwarded: 'Awarded +{total} pts',
    toastAwardedBonus: 'Awarded +{total} pts (includes +{bonus} early-bird bonus!)',
    toastSentBack: 'Task sent back to In Progress.',
    toastTaskRemoved: 'Task removed.',
    toastRewardClaimed: '🎉 Reward claimed! Enjoy!',
    toastRewardRemoved: 'Reward removed.',
    toastTaskAdded: 'New quest added to Backlog!',
    toastCategoryAdded: 'Category "{name}" added!',
    toastRewardAdded: 'Reward "{name}" added!',
    toastSuggestionSent: 'Suggestion sent to parents for approval!',
    toastSuggestionApproved: 'Suggestion approved and added to Backlog!',
    bonusIfOnTime: '+{n} bonus if on time',
    // Default category names
    catSchool: 'School',
    catSports: 'Sports',
    catHomeDuties: 'Home Duties',
    catOther: 'Other',
    general: 'General',
  },
  uk: {
    appSubtitle: 'Сімейна гра щоденних завдань',
    newFamily: 'Нова сім’я',
    child: 'Дитина',
    parent: 'Батьки',
    level: 'Рівень',
    parentsLabel: 'Батьки',
    availablePoints: 'Доступні бали',
    completedToday: 'Виконано сьогодні',
    waitingApproval: 'Очікує підтвердження',
    questBoard: 'Дошка квестів',
    completedHistory: 'Історія виконання',
    suggestExtraTask: 'Запропонувати завдання',
    newTask: 'Нове завдання',
    newCategory: 'Нова категорія',
    newReward: 'Нова нагорода',
    tasksWaitingConfirmation: 'Завдання на підтвердження',
    childSuggestions: 'Пропозиції завдань від дитини',
    yourSuggestionsWaiting: 'Твої запропоновані завдання очікують на батьків',
    confirm: 'Підтвердити',
    returnBtn: 'Повернути',
    estimateApprove: 'Оцінити і схвалити',
    decline: 'Відхилити',
    backlog: 'Беклог',
    inProgress: 'В процесі',
    done: 'Готово',
    rewards: 'Нагороди',
    emptyBacklog: 'У беклозі немає квестів!',
    emptyInProgress: 'Почни квест із беклогу!',
    emptyDone: 'Виконані квести з’являться тут!',
    loading: 'Завантаження QuestBoard...',
    pts: 'балів',
    bonus: 'бонус',
    bonusTooltip: 'Бонус за виконання до дедлайну',
    daily: 'Щоденне',
    oneTime: 'Одноразове',
    due: 'До',
    waitingParent: 'Очікує на батьків',
    confirmed: 'Підтверджено',
    bonusAwarded: '(+Бонус!)',
    startQuest: 'Почати квест',
    markDone: 'Готово!',
    confirmAward: 'Підтвердити й нарахувати',
    sendBack: 'Повернути',
    backToInProgress: 'Назад у процес',
    deleteTask: 'Видалити завдання',
    add: 'Додати',
    noRewardsParent: 'Нагород ще немає. Додайте цікаву нагороду для мотивації!',
    noRewardsChild: 'Нагород ще немає. Попроси батьків додати нагороди!',
    deleteReward: 'Видалити нагороду',
    progress: 'Прогрес',
    claimReward: 'Отримати нагороду!',
    needMorePts: 'Потрібно ще {n} балів',
    emptyHistory: 'Ще немає виконаних завдань чи отриманих нагород. Виконай квест, щоб почати історію!',
    today: 'Сьогодні',
    includesBonus: 'Включає +{n} бонусних балів за швидкість!',
    // Family modal
    createFamilyTitle: 'Створити нову сімейну групу',
    familyName: 'Назва сім’ї',
    familyNamePlaceholder: 'напр., Родина Коваленків',
    parent1Name: 'Ім’я першого з батьків',
    parent1Placeholder: 'напр., Мама / Олена',
    addSecondParent: 'Додати другого з батьків',
    parent2Placeholder: 'напр., Тато / Марко',
    childName: 'Ім’я дитини',
    childNamePlaceholder: 'напр., Софія',
    childAvatar: 'Аватар дитини',
    parentPinLabel: 'PIN для батьків (необов’язково, захищає панель батьків)',
    parentPinPlaceholder: 'Залиште порожнім без PIN',
    cancel: 'Скасувати',
    creating: 'Створення...',
    createFamilyBtn: 'Створити сім’ю',
    familyRequiredErr: 'Вкажіть назву сім’ї, щонайменше одного з батьків та ім’я дитини.',
    // Pin modal
    parentAccess: 'Доступ для батьків',
    pinPrompt: 'Введіть батьківський PIN для {name}, щоб відкрити панель батьків.',
    pinLabel: 'PIN',
    pinPlaceholder: 'Введіть PIN (демо: 1234)',
    pinIncorrect: 'Неправильний PIN. (Підказка: для демо-сім’ї PIN 1234)',
    pinError: 'Не вдалося перевірити PIN.',
    checking: 'Перевірка...',
    unlock: 'Увійти',
    // Parent modals
    createQuestTitle: 'Створити новий квест',
    questTitle: 'Назва квесту',
    questTitlePlaceholder: 'напр., Повторити таблицю множення',
    description: 'Опис',
    questDescPlaceholder: 'Деталі або підказки для виконання...',
    category: 'Категорія',
    frequency: 'Періодичність',
    oneTimeTask: 'Одноразове завдання',
    dailyTask: 'Щоденне завдання',
    rewardPoints: 'Бали за виконання',
    earlyBirdBonus: 'Бонус за виконання вчасно',
    deadlineOptional: 'Дедлайн (необов’язково — виконай раніше за бонус!)',
    createQuestBtn: 'Створити квест',
    newCategoryTitle: 'Нова категорія завдань',
    categoryName: 'Назва категорії',
    categoryPlaceholder: 'напр., Музика, Читання, Малювання',
    emojiIcon: 'Іконка (емодзі)',
    badgeColor: 'Колір мітки',
    adding: 'Додавання...',
    addCategoryBtn: 'Додати категорію',
    createRewardTitle: 'Створити нову нагороду',
    rewardTitle: 'Назва нагороди',
    rewardPlaceholder: 'напр., Вибір меню на вечерю',
    rewardDescPlaceholder: 'Що отримає дитина?',
    pointCost: 'Вартість у балах',
    addRewardBtn: 'Додати нагороду',
    approveSuggestionTitle: 'Схвалити та оцінити завдання',
    estimatedPoints: 'Оцінка в балах',
    earlyBirdShort: 'Бонус за швидкість',
    deadlineShort: 'Дедлайн (необов’язково)',
    approving: 'Схвалення...',
    approveToBacklog: 'Схвалити в беклог',
    // Suggest modal
    suggestTitle: 'Запропонувати додатковий квест',
    suggestIntro: 'Хочеш заробити більше балів? Запропонуй завдання батькам на схвалення та оцінку!',
    whatToDo: 'Що ти хочеш зробити?',
    suggestPlaceholder: 'напр., Прибрати на книжковій полиці',
    detailsOptional: 'Деталі (необов’язково)',
    suggestDescPlaceholder: 'Розкажи батькам, як ти це зробиш...',
    sending: 'Надсилання...',
    sendToParents: 'Надіслати батькам',
    // Toasts
    toastParentUnlocked: 'Панель батьків відкрито!',
    toastWelcome: 'Вітаємо, {name}!',
    toastMovedDone: 'Квест переміщено в «Готово»! Очікуємо підтвердження батьків.',
    toastAwarded: 'Нараховано +{total} балів',
    toastAwardedBonus: 'Нараховано +{total} балів (включаючи +{bonus} бонус!)',
    toastSentBack: 'Завдання повернуто в «В процесі».',
    toastTaskRemoved: 'Завдання видалено.',
    toastRewardClaimed: '🎉 Нагороду отримано! Насолоджуйся!',
    toastRewardRemoved: 'Нагороду видалено.',
    toastTaskAdded: 'Новий квест додано в беклог!',
    toastCategoryAdded: 'Категорію «{name}» додано!',
    toastRewardAdded: 'Нагороду «{name}» додано!',
    toastSuggestionSent: 'Пропозицію надіслано батькам на схвалення!',
    toastSuggestionApproved: 'Пропозицію схвалено і додано в беклог!',
    bonusIfOnTime: '+{n} бонус, якщо вчасно',
    // Default category names
    catSchool: 'Школа',
    catSports: 'Спорт',
    catHomeDuties: 'Домашні справи',
    catOther: 'Інше',
    general: 'Загальне',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  locale: string;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  translateCategoryName: (name: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'questboard_lang';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'uk' || saved === 'en' ? saved : 'en';
  });

  const setLang = (next: Language) => {
    setLangState(next);
    localStorage.setItem(STORAGE_KEY, next);
  };

  const t = (key: TranslationKey, vars?: Record<string, string | number>): string => {
    let text: string = translations[lang][key] ?? translations.en[key];
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        text = text.replace(`{${k}}`, String(v));
      }
    }
    return text;
  };

  const translateCategoryName = (name: string): string => {
    const lower = name.trim().toLowerCase();
    if (lower === 'school') return t('catSchool');
    if (lower === 'sports') return t('catSports');
    if (lower === 'home duties') return t('catHomeDuties');
    if (lower === 'other') return t('catOther');
    return name;
  };

  const locale = lang === 'uk' ? 'uk-UA' : 'en-US';

  return (
    <I18nContext.Provider value={{ lang, setLang, locale, t, translateCategoryName }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
