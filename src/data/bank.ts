import data from './tasks.json'
import type { Task } from '../domain/types.ts'
import { parseBank } from '../domain/bank-format.ts'

export const tasks: Task[] = parseBank(data).toSorted((left, right) => left.number - right.number)
