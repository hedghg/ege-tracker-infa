import type { Difficulty } from '../domain/types.ts'

export const topics = [
  'Графы и таблицы', 'Логические выражения', 'Поиск в базе данных',
  'Кодирование информации', 'Алгоритмы и автоматы', 'Исполнитель Черепаха',
  'Графика и звук', 'Комбинаторика', 'Электронные таблицы', 'Поиск в тексте',
  'Объём памяти', 'Машина Тьюринга', 'IP-адреса и маски', 'Системы счисления',
  'Логика и множества', 'Рекурсия', 'Обработка последовательностей',
  'Робот и динамика', 'Теория игр: один ход', 'Теория игр: стратегия',
  'Теория игр: анализ', 'Параллельные процессы', 'Траектории исполнителя',
  'Обработка строк', 'Делители и маски', 'Сортировка и отбор', 'Кластеризация точек',
]

export const difficulties: Record<Difficulty, { label: string; weight: number; xp: number }> = {
  easy: { label: 'Лёгкая', weight: 1, xp: 10 },
  medium: { label: 'Средняя', weight: 2, xp: 20 },
  hard: { label: 'Сложная', weight: 3, xp: 30 },
}

export const progressConfig = {
  defaultGoal: 4,
  goalsByNumber: {} as Partial<Record<number, number>>,
  ranks: [
    { name: 'Новичок', weight: 0, numbers: 0, perNumber: 1 },
    { name: 'Бронза', weight: 5, numbers: 3, perNumber: 1 },
    { name: 'Серебро', weight: 12, numbers: 5, perNumber: 1 },
    { name: 'Золото', weight: 21, numbers: 6, perNumber: 2 },
    { name: 'Платина', weight: 30, numbers: 8, perNumber: 2 },
  ],
}

export const dailyConfig = { practiceCount: 2, practicePoints: 10, focusPoints: 15 }
export const league = [
  { name: 'Бронзовая', points: 0 },
  { name: 'Серебряная', points: 25 },
  { name: 'Золотая', points: 50 },
  { name: 'Платиновая', points: 80 },
]

export const examConfig = {
  title: 'Мини-пробник',
  minutes: 25,
  taskIds: ['kege-01-10001', 'kege-04-10001', 'kege-05-10001', 'kege-08-10001', 'kege-14-10001', 'kege-13-10001'],
}

export const fullExamConfig = {
  title: 'Полный пробник',
  minutes: 235,
  numbers: topics.map((_, index) => index + 1),
}
