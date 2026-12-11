/**
 * QuestBoard main page container.
 * Connects the stateful `useBoardController` hook to the separated
 * `BoardTemplate` presentational layout so logic and markup remain cleanly decoupled.
 */

import { useBoardController } from './modules/board/useBoardController';
import { BoardTemplate } from './modules/board/BoardTemplate';

export function App() {
  const controller = useBoardController();
  return <BoardTemplate controller={controller} />;
}
