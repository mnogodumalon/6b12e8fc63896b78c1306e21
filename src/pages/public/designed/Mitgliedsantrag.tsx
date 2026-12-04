// Generated from the plan — the page „mitgliedsantrag“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useMitgliedsantragPage } from '@/lib/journey/pages/Mitgliedsantrag';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function Mitgliedsantrag() {
  return <DesignedPage slug="mitgliedsantrag" blocks={PAGE_BLOCKS['mitgliedsantrag']} page={useMitgliedsantragPage()} draw={DRAW} />;
}
