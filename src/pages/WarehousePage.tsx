import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useLocations } from '../api/hooks';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LastUpdated } from '../components/common/LastUpdated';
import { DetailsPanel } from '../components/warehouse/DetailsPanel';
import { MapLegend } from '../components/warehouse/MapLegend';
import { WarehouseMap, WarehouseMapSkeleton } from '../components/warehouse/WarehouseMap';

export function WarehousePage() {
  const locations = useLocations();
  // Only the code is remembered. The details come from the newest data, so they follow the map.
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const selected = locations.data?.find((location) => location.code === selectedCode);

  return (
    <>
      <Typography variant="h1" gutterBottom>
        Warehouse
      </Typography>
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
          <DetailsPanel location={selected} onClose={() => setSelectedCode(null)} />
        </Box>
      )}
    </>
  );
}
