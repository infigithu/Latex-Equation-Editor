import { lazy, Suspense } from "react";
import type { PreviewPaneHandle } from "./PreviewPaneImpl";

export type { PreviewPaneHandle };

/**
 * The visual (MathLive) editor is the heaviest dependency of the page, but nothing else
 * needs it to render. Load it as its own chunk so the editor shell, code pane, output and
 * symbol palette don't wait for it. Calling load() here, at module evaluation, starts the
 * download in parallel with hydration instead of after the first render.
 */
const load = () => import("./PreviewPaneImpl");
const Impl = lazy(load);
void load();

type Props = React.ComponentProps<typeof Impl>;

export default function PreviewPane(props: Props) {
  return (
    <Suspense
      fallback={
        // Same box as the real card (see PreviewPaneImpl) so nothing moves when it loads.
        <div className="relative flex flex-col">
          <div className="card relative z-10 min-h-[234px] min-[328px]:min-h-[210px] min-[480px]:min-h-[182px] shrink-0 animate-pulse bg-elevated/20 lg:min-h-(--h-vis)" aria-hidden="true" />
        </div>
      }
    >
      <Impl {...props} />
    </Suspense>
  );
}
