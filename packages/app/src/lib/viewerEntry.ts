/**
 * What a link into the student viewer (`/a/:activityId`) may carry in its
 * router state. The viewer's URL names no class (an activity can sit in
 * several classes, or none, behind a share link), so a page that knows the
 * class passes it here: Home's class rows and Continue card, the Today page,
 * and the unit tracker's next-step link. The DoL-practice round trip and a
 * re-sign-in drop it, and the panel then shows no link.
 *
 * - `back`: PA-7, the Today list the student came from.
 * - `classId`: E-5 (docs/design/descriptor-feedback.md R8a). The completion
 *   panel links to that class's progress page (`/progress/:classId`, the unit
 *   tracker). With no class, the panel shows no link.
 */
export interface ViewerEntryState {
    back?: string;
    classId?: string;
}
