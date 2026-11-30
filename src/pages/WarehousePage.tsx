import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import { useLocations } from '../api/hooks';
import type { Pallet } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { can } from '../auth/roles';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LastUpdated } from '../components/common/LastUpdated';
import { SuccessSnackbar } from '../components/common/SuccessSnackbar';
import { DetailsPanel } from '../components/warehouse/DetailsPanel';
import { LoadDialog } from '../components/warehouse/LoadDialog';
import { MapLegend } from '../components/warehouse/MapLegend';
import { UnloadDialog } from '../components/warehouse/UnloadDialog';
import { WarehouseMap, WarehouseMapSkeleton } from '../components/warehouse/WarehouseMap';

type OpenDialog =
  | { type: 'load'; code: string }
  | { type: 'unload'; code: string; pallet: Pallet };

export function WarehousePage() {
  const canChangeStock = can(useUser().role, 'changeStock');
  const locations = useLocations();
  // noSsr: measure before the first drawing, so the wrong version never flashes up.
  const isWide = useMediaQuery(useTheme().breakpoints.up('md'), { noSsr: true });

  // Only the code is remembered. The details come from the newest data, so they follow the map.
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const selected = locations.data?.find((location) => location.code === selectedCode);

  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);

  const closeDialog = () => setDialog(null);
  const onDone = (text: string) => {
    closeDialog();
    // On narrow screens the details cover the map, so close them to show the result.
    if (!isWide) setSelectedCode(null);
    setMessage({ id: Date.now(), text });
  };

  const openLoad = (code: string) => setDialog({ type: 'load', code });

  let actions = null;
  if (canChangeStock && selected?.pallet) {
    const { code, pallet } = selected;
    actions = (
      <Button
        variant="contained"
        sx={{ mt: 2 }}
        onClick={() => setDialog({ type: 'unload', code, pallet })}
      >
        Unload
      </Button>
    );
  } else if (canChangeStock && selected?.kind === 'STORAGE') {
    actions = (
      <Button variant="contained" sx={{ mt: 2 }} onClick={() => openLoad(selected.code)}>
        Load here
      </Button>
    );
  }

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="h1">Warehouse</Typography>
        {canChangeStock && locations.data && (
          <Button variant="contained" onClick={() => openLoad('')}>
            Load pallet
          </Button>
        )}
      </Box>

      {locations.isPending && <WarehouseMapSkeleton />}
      {locations.isLoadingError && (
        <ErrorAlert message={locations.error.message} onRetry={() => void locations.refetch()} />
      )}
      {locations.data?.length === 0 && <Typography>The warehouse has no locations.</Typography>}
      {locations.data && locations.data.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 320px' },
          }}
        >
          <Paper sx={{ p: { xs: 1, sm: 2 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <MapLegend locations={locations.data} />
            <WarehouseMap
              locations={locations.data}
              selectedCode={selectedCode}
              onSelect={setSelectedCode}
            />
            <LastUpdated
              at={locations.dataUpdatedAt}
              isStale={locations.isRefetchError || locations.isPaused}
            />
          </Paper>
          <DetailsPanel
            location={selected}
            isWide={isWide}
            actions={actions}
            onClose={() => setSelectedCode(null)}
          />
        </Box>
      )}

      {/* Added only while open, so each time starts with an empty form and no old error. */}
      {dialog?.type === 'load' && (
        <LoadDialog
          locations={locations.data ?? []}
          initialCode={dialog.code}
          onClose={closeDialog}
          onLoaded={(pallet) => onDone(`Pallet ${pallet.pallet_number} loaded at ${pallet.location}.`)}
        />
      )}
      {dialog?.type === 'unload' && (
        <UnloadDialog
          pallet={dialog.pallet}
          locationCode={dialog.code}
          onClose={closeDialog}
          onUnloaded={(pallet) => onDone(`Pallet ${pallet.pallet_number} unloaded from ${dialog.code}.`)}
        />
      )}
      <SuccessSnackbar message={message} onClose={() => setMessage(null)} />
    </>
  );
}
