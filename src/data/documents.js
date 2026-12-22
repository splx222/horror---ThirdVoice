// Documents and items: the paper is printed in English (print[]), the reading text on screen is Russian (body).
export const DOCS = {
  fuse: { name: 'Предохранитель', kind: 'fuse', title: 'ПРЕДОХРАНИТЕЛЬ', body: '' },
  lab_key: { name: 'Ключ-карта лаборатории', kind: 'pass', title: 'КЛЮЧ-КАРТА', body: 'Карта допуска в нижние лаборатории. На ней нацарапано: «Не оборачивайся».' },
  pass: {
    name: 'Пропуск', kind: 'pass', title: 'ПРОПУСК',
    body: 'Пропуск матери.\n\nSTATION 09 · WARD, E. · допуск четвёртого уровня.\n\nОн лежал в коробке с её вещами все эти двенадцать лет.',
  },
  photo: {
    name: 'Фотография матери', kind: 'photo', title: 'ФОТОГРАФИЯ',
    body: 'Мама. Она не улыбается — смотрит прямо в объектив, будто знает, кто однажды будет держать этот снимок.\n\nНа обороте, её почерком:\n«Вернёмся к ужину. 1986».\n\nОна так и не вернулась.',
  },
  plan: {
    name: 'План станции', kind: 'paper', print: ['STATION 09', 'LEVEL PLAN', 'L1 ENTRY / GUARD', 'L2 ADMIN  L3 MEDICAL', 'L4 ARCHIVE  L5 HALL'], title: 'ПЛАН СТАНЦИИ 09',
    body: 'Уровень 1 — вход, пост охраны, грузовой лифт.\nУровень 2 — административное крыло.\nУровень 3 — медицинское отделение, аварийные распределители питания.\nУровень 4 — архив, лаборатории записи.\nУровень 5 — центральный экспериментальный зал, акустическая установка.\n\nАварийный выход — за залом, через сервисный коридор.\n\n(Красным обведено: «НИЖНИЕ ЛАБОРАТОРИИ — только при включённых распределителях D1 и D2».)',
  },
  guard_log: {
    name: 'Журнал охранника', kind: 'paper', print: ['GUARD LOG', 'NOV 19 1986', '23:40 ... ???'], title: 'ЖУРНАЛ ПОСТА',
    body: '19 ноября 1986.\n\n22:10 — всё спокойно. Лифт на нижние уровни в рабочем состоянии.\n23:15 — по внутренней связи кто-то зовёт меня по имени. Голос жены. Жена дома, в другом штате.\n23:40 — на мониторе у ворот стоит человек. Я вышел — никого. Вернулся — он на мониторе снова, уже ближе.\n23:47 — связь с нижними уровнями пропала. Спускаться не буду.',
  },
  guard_note: {
    name: 'Записка', kind: 'paper', print: ['NOTE', 'DO NOT GO DOWN'], title: 'ЗАПИСКА НА СТОЛЕ',
    body: 'Не спускайтесь вниз.\nЕсли услышите, что вас зовут по имени, — не отвечайте.',
  },
  memo_director: {
    name: 'Служебная записка', kind: 'paper', print: ['MEMORANDUM', 'FROM: DIRECTOR', 'RE: REPORTS'], title: 'СЛУЖЕБНАЯ ЗАПИСКА',
    body: 'От: директор станции.\nКому: все сотрудники.\n\nСообщения о «голосах» из отключённой аппаратуры считать техническими сбоями. Продолжайте работу.\n\nНикаких упоминаний о голосах в отчётах. Это приказ.',
  },
  diary_1: {
    name: 'Дневник сотрудника', kind: 'paper', print: ['PERSONAL DIARY', 'OCT 1986'], title: 'ЛИЧНЫЙ ДНЕВНИК',
    body: '30 октября.\nВчера слышал за стеной собственный голос. Я точно знаю, что стоял в коридоре один. Установка записывает то, чего мы не говорили. Сегодня никто не пришёл на смену в лабораторию №3.\n\n2 ноября.\nОно повторяет за нами. Не слова — интонации. Как будто учится быть человеком.',
  },
  diary_2: {
    name: 'Дневник сотрудника', kind: 'paper', print: ['PERSONAL DIARY', 'NOV 1986'], title: 'ЛИЧНЫЙ ДНЕВНИК',
    body: '12 ноября.\nУчёные спорят: феномен не просто хранит информацию. Он наблюдает. Он пытается понять, что значит быть человеком. Его назвали «Эхо».\n\n17 ноября.\nДоктор Уорд почти не выходит из лаборатории. Говорят, она приводит с собой сына. Здесь, под землёй, куда нельзя детям.',
  },
  protocol: {
    name: 'Экстренный протокол', kind: 'folder', print: ['EMERGENCY', 'PROTOCOL 09'], title: 'ЭКСТРЕННЫЙ ПРОТОКОЛ',
    body: 'В 1986 году на станции 09 проводились эксперименты по изучению человеческого сознания посредством акустических частот. Звуковые колебания сохраняли фрагменты памяти, эмоциональные реакции и элементы личности.\n\nЧерез несколько месяцев аппаратура начала воспроизводить разговоры, которых не записывали. Феномен учится. Он наблюдает.\n\n19 ноября 1986 связь со станцией потеряна. Сорок семь сотрудников исчезли. Станция закрыта и засекречена.',
  },
  incident: {
    name: 'Отчёт об инциденте', kind: 'paper', print: ['INCIDENT REPORT', 'NOV 19 1986'], title: 'ОТЧЁТ ОБ ИНЦИДЕНТЕ — 19 НОЯБРЯ 1986',
    body: 'В ночь катастрофы Даниэль находился на станции вместе с матерью.\n\nОн погиб во время аварии.',
  },
  notes_elizabeth: {
    name: 'Заметки Элизабет', kind: 'paper', print: ['E. WARD', 'PRIVATE NOTES'], title: 'ЛИЧНЫЕ ЗАМЕТКИ Э. УОРД',
    body: 'Элизабет, не способная принять смерть сына, использовала экспериментальную установку для восстановления его сознания.\n\nЭксперимент оказался успешным.\n\nПо крайней мере, так она считала.',
  },
  card09d: {
    name: 'Медицинское дело 09-D', kind: 'folder', print: ['STATION 09 — CLASSIFIED', 'SUBJECT 09-D', 'Name: Daniel Ward  Age: 8', 'Status: DECEASED'], title: 'МЕДИЦИНСКАЯ КАРТА',
    body: 'STATION 09 — СЕКРЕТНО\n\nСУБЪЕКТ 09-D\n\nИмя: Даниэль Уорд\nВозраст: 8 лет\nДата: 19 ноября 1986 года\nСтатус: ПОГИБ\nПрограмма: Акустическая реконструкция сознания\nРуководитель: Доктор Элизабет Уорд\n\nДоступ разрешён исключительно сотрудникам четвёртого уровня.',
  },
  photo09d: {
    name: 'Ваша фотография', kind: 'photo', title: 'ФОТОГРАФИЯ В ДЕЛЕ',
    body: 'Мальчик лет восьми. Красная куртка. Улыбается.\n\nЭто ты.\n\nНа обороте штамп: «09-D».',
  },
  truth_protocol: {
    name: 'Протокол аварийного отключения', kind: 'folder', print: ['EMERGENCY', 'SHUTDOWN 09'], title: 'ПРОТОКОЛ — ЦЕНТРАЛЬНЫЙ ЗАЛ',
    body: 'Элизабет попыталась уничтожить установку после того, как поняла истинную природу Эха. Но было слишком поздно.\n\nЕё собственное сознание оказалось сохранено внутри системы вместе с десятками других людей.\n\nЭхо не является обычным существом. Оно состоит из воспоминаний, голосов и фрагментов человеческих личностей.\n\nДвенадцать лет оно пыталось создать человека, способного покинуть станцию. Даниэль — его самая совершенная реконструкция.\n\nЕсли он войдёт в камеру, процесс завершится. Эхо сможет выбраться наружу.',
  },
  child_drawing: {
    name: 'Детский рисунок', kind: 'paper', print: ['MY STATION', 'by Danny'], title: 'РИСУНОК',
    body: 'Подписано неровными буквами: «Моя станция. Мама работает тут».\n\nМного маленьких фигурок. Под землёй. И одна большая, у входа, без лица.',
  },
  radio_note: {
    name: 'Стикер', kind: 'paper', print: ['REMEMBER:', 'DON\'T ANSWER'], title: 'СТИКЕР НА МОНИТОРЕ',
    body: 'Не отвечай на третий голос.',
  },
};

export const TAPES = {
  LOG1: { label: ['SEP 3, 1986', 'E. WARD'], cap: 'Аудиозапись №1 · 3 сентября 1986 года', lines: ['LOG1_01', 'LOG1_02', 'LOG1_03'] },
  LOG2: { label: ['OCT 27, 1986', 'E. WARD'], cap: 'Аудиозапись №2 · 27 октября 1986 года', lines: ['LOG2_01', 'LOG2_02', 'LOG2_03', 'LOG2_04', 'LOG2_05'] },
  LOG3: { label: ['NOV 16, 1986', 'E. WARD'], cap: 'Аудиозапись №3 · 16 ноября 1986 года', lines: ['LOG3_01', 'LOG3_02', 'LOG3_03', 'LOG3_04'] },
  GUARD: { label: ['GUARD POST', 'NOV 19'], cap: 'Запись поста охраны', lines: ['GRD_01', 'GRD_02'] },
  DIR: { label: ['DIRECTOR', 'MEMO DICT.'], cap: 'Диктофонная запись директора', lines: ['DIR_01', 'DIR_02'] },
  SCI2: { label: ['LAB 3', 'NOTES'], cap: 'Лабораторная запись', lines: ['SCI2_01', 'SCI2_02'] },
  SCI1: { label: ['LAB LOG 112'], cap: 'Лабораторная запись №112', lines: ['SCI1_01', 'SCI1_02'] },
  LOG4: { label: ['E. WARD', 'LAST'], cap: 'Аудиозапись Элизабет', lines: ['LOG4_01', 'LOG4_02', 'LOG4_03', 'LOG4_04', 'LOG4_05', 'LOG4_06'] },
  DTAPE: { label: ['TO MYSELF'], cap: '', lines: ['DTAPE_01', 'DTAPE_02', 'DTAPE_03', 'DTAPE_04'], gaps: [0.8, 0.8, 4.5] },
  EXP34: { label: ['EXPERIMENT 34'], cap: 'Эксперимент №34', lines: ['EXP34_01', 'EXP34_02', 'EXP34_03', 'EXP34_04', 'EXP34_05', 'EXP34_06', 'EXP34_07', 'EXP34_08', 'EXP34_09'], gaps: [0.8, 0.8, 0.8, 2.2, 0.8, 0.8, 5.5, 1.5] },
};

// Optional tapes (not needed for the story). Each playthrough places a different selection of them (interaction/extratapes.js).
// seq: a line id, or { line, fx, rate, who, behind } / { wait } / { sfx, where, vol } / { steps } / { pick: 'runs', a, b };
// post: the same, after the recorder is put away. areas: where the tape can lie.
export const EXTRA_TAPES = {
  XG1: { label: ['CAM 4', 'NOV 2, 1986'], cap: 'Пост охраны · 2 ноября 1986 года', areas: ['ground', 'admin'], seq: ['XG1_01', 'XG1_02', 'XG1_03'] },
  XG2: { label: ['RADIO CHECK'], cap: 'Проверка связи', areas: ['ground', 'admin', 'medical'], seq: ['XG2_01', 'XG2_02', { wait: 1.8 }, { line: 'XG2_01', fx: 'radio', rate: 0.97, who: '' }, { wait: 1.4 }, 'XG2_03'] },
  XG3: { label: ['GATE', 'NOV 19'], cap: 'Пост охраны · 19 ноября 1986 года', areas: ['ground', 'admin'], seq: ['XG3_01', 'XG3_02'] },
  XT4: { label: ['VENT 2', 'MAINT.'], cap: 'Техобслуживание · вентшахта 2', areas: ['admin', 'medical'], seq: ['XT4_01', 'XT4_02', 'XT4_03'], post: [{ wait: 1.6 }, { sfx: 'pipeKnock', where: 'above', vol: 1.6 }, { wait: 1.4 }, { sfx: 'pipeKnock', where: 'above', vol: 1.9 }] },
  XT5: { label: ['FREIGHT ELEV.', 'MAINT.'], cap: 'Техобслуживание · грузовой лифт', areas: ['ground', 'admin'], seq: ['XT5_01', 'XT5_02', { wait: 1.2 }, 'XT5_03'] },
  XN1: { label: ['WARD B', 'NIGHT LOG'], cap: 'Ночной журнал · палата 7', areas: ['medical'], seq: ['XN1_01', 'XN1_02', 'XN1_03'] },
  XN2: { label: ['INVENTORY'], cap: 'Инвентаризация · процедурная', areas: ['medical'], seq: ['XN2_01', 'XN2_02', { wait: 0.6 }, 'XN2_03'] },
  XN3: { label: ['PERSONAL', 'R. HARPER'], cap: 'Личная запись', areas: ['medical'], seq: ['XN3_01', { wait: 1.0 }, 'XN3_02'] },
  XS1: { label: ['TEST 51'], cap: 'Лабораторная запись · тест 51', areas: ['medical', 'archive', 'hall'], seq: ['XS1_01', 'XS1_02', 'XS1_03', { sfx: 'breathLow', where: 'rec', vol: 1.2 }] },
  XS2: { label: ['SUBJECT 12'], cap: 'Лабораторная запись · субъект 12', areas: ['medical'], seq: ['XS2_01', 'XS2_02', { wait: 0.8 }, 'XS2_03'] },
  XS3: { label: ["DON'T PLAY"], cap: '', areas: ['admin', 'medical', 'archive'], seq: ['XS3_01', 'XS3_02', { wait: 1.8 }, 'XS3_03'], post: [{ wait: 1.2 }, { sfx: 'scareKnock3', where: 'inwall', vol: 1.5 }] },
  XS4: { label: ['FOR KATIE', 'HAPPY B-DAY'], cap: 'Для Кэти', areas: ['admin', 'medical', 'archive'], seq: ['XS4_01', 'XS4_02', { wait: 0.8 }, 'XS4_03'] },
  XD1: { label: ['ROLL CALL', 'NOV 18'], cap: 'Директор · 18 ноября 1986 года', areas: ['admin', 'archive'], seq: ['XD1_01', 'XD1_02', { wait: 0.8 }, 'XD1_03'] },
  XD2: { label: ['ORDER NO. 7'], cap: 'Приказ №7', areas: ['admin', 'archive'], seq: ['XD2_01', 'XD2_02', { wait: 1.5 }, 'XD2_03'] },
  XL1: { label: ["DANNY'S", 'TAPE'], cap: 'Кассета Дэнни', areas: ['admin', 'archive', 'hall'], seq: ['XL1_01', 'XL1_02', { wait: 0.6 }, 'XL1_03'] },
  XL2: { label: ['HIDE & SEEK'], cap: '', areas: ['medical', 'archive', 'hall'], seq: ['XL2_01', { wait: 2.5 }, 'XL2_02', { wait: 2.2 }, { line: 'XE1_01', fx: 'echo-whisper', behind: true, who: '' }] },
  XE2: { label: [''], cap: '', areas: ['medical', 'archive', 'hall'], seq: ['XE2_01', 'XE2_02', { wait: 0.8 }, { steps: 9 }, { wait: 1.0 }, { pick: 'runs', a: 'XE2_03', b: 'XE2_04' }], fx: 'echo' },
  XE3: { label: ['47'], cap: '', areas: ['archive', 'hall'], seq: ['XE3_01', { wait: 2.2 }, 'XE3_02'], fx: 'echo' },
  XW1: { label: ['E. WARD', 'HOME'], cap: 'Элизабет · личная запись', areas: ['admin', 'archive'], seq: ['XW1_01', 'XW1_02', { wait: 0.8 }, 'XW1_03'] },
  XA1: { label: ['PA REEL 3'], cap: 'Катушка системы оповещения', areas: ['medical', 'archive'], seq: ['XA1_01', 'XA1_02', { wait: 1.0 }, 'XA1_03'], fx: 'reel' },
};
// merged into TAPES (marked extra) so they are taken, examined and played like any tape; lines = the spoken ids
for (const [k, t] of Object.entries(EXTRA_TAPES)) TAPES[k] = { ...t, extra: true, lines: t.seq.filter((q) => typeof q === 'string') };
