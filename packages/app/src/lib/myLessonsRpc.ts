// The student's lesson-list RPC names (migration 0128): no imports, like
// classLessonsRpc.ts, and apart from it so Home doesn't download the teacher's.
export const MY_LESSONS_RPC = {
    myList: 'my_class_lessons',
    nextLessons: 'my_next_lessons',
    tick: 'set_lesson_tick',
} as const;
