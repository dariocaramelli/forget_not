import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';

import { confirm } from './confirm';

/**
 * Asks before leaving a screen with unsaved edits. Returns `leave`, which closes the screen
 * without asking (call it after saving or deleting).
 */
export function useUnsavedChanges(dirty: boolean): () => void {
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState(false);

  usePreventRemove(dirty && !leaving, ({ data }) => {
    confirm('Discard changes?', 'Your edits on this screen have not been saved.', 'Discard', true).then((ok) => {
      if (ok) navigation.dispatch(data.action);
    });
  });

  useEffect(() => {
    if (leaving) router.back();
  }, [leaving]);

  return () => setLeaving(true);
}
