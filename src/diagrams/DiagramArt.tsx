// The drawing half of a blog diagram — its own lazy chunk, so rough.js and the
// Caveat font never weigh on pages without figures. Diagram.tsx (eager) owns
// the figure, its reserved height, the caption and the draw-on timing.
import '@fontsource-variable/caveat/wght.css'
import { DIAGRAMS } from './registry'
import { ExpectedSizeContext, NarrowContext, SeedContext } from './sketch'

export default function DiagramArt({ id, narrow, size }: { id: string; narrow: boolean; size: [number, number] }) {
  const C = DIAGRAMS[id]
  if (!C) return null
  return (
    <SeedContext.Provider value={id}>
      <NarrowContext.Provider value={narrow}>
        <ExpectedSizeContext.Provider value={size}>
          <C narrow={narrow} />
        </ExpectedSizeContext.Provider>
      </NarrowContext.Provider>
    </SeedContext.Provider>
  )
}
