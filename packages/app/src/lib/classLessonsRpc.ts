// The lesson list's RPC names (migration 0128). A module of its own, with no
// imports, so e2e route mocks import the production constants (policy P2).
export const CLASS_LESSONS_RPC = {
    list: 'class_lessons',
    checkIns: 'class_check_ins',
    add: 'add_class_lessons',
    update: 'update_class_lesson',
    remove: 'delete_class_lesson',
    reorderList: 'reorder_class_lessons',
    setActivities: 'set_lesson_activities',
    copy: 'copy_class_lessons',
    setCheckIn: 'set_lesson_check_in',
} as const;
