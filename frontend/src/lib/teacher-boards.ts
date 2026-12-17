export const teacherBoards = ['TEACHER_KINDERGARTEN', 'TEACHER_SPECIAL', 'TEACHER_DAYCARE'] as const;
export type TeacherBoard = (typeof teacherBoards)[number];

export function isTeacherBoard(key: string): key is TeacherBoard {
  return teacherBoards.some((category) => category === key);
}
