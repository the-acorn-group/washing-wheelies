import { TableSkeleton } from "../_components/skeletons";
import { TASK_COLUMNS } from "./columns";
import { AddTask, StateTabs, TasksHeader } from "./chrome";

// Everything except the list is real: the header, the add-task form and the
// tabs are all static, so there is nothing to wait for and nothing to grey out.
export default function LoadingTasks() {
  return (
    <>
      <TasksHeader />
      <AddTask />
      <StateTabs />
      <TableSkeleton columns={TASK_COLUMNS} rows={6} />
    </>
  );
}
