import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography
} from '@mui/material'
import { useSimpleSWR } from 'src/hooks/swr/swrhooks'
import { ENDURL } from 'src/utils/constants/endurl.utils'
import { getErrorMessage } from 'src/api/axios/errorhandler'

export interface RawStockSummaryRow {
  exch_seg: string
  asset_class: string
  total_count: number
  approved_count: number
  pending_count: number
  rejected_count: number
  tradable_candidate_count: number
  in_stock_master_count: number
  active_in_master_count: number
  in_index_master_count: number
  sample_1: string | null
  sample_2: string | null
  section: 'cash' | 'derivatives'
  importance: 'MUST_USE' | 'LATER' | 'CLEANUP' | 'IGNORE'
  importanceLabel: string
  targetTable: string
  description: string
}

export interface RawStocksSummaryData {
  totals: {
    totalRaw: number
    cashEquities: number
    spotIndices: number
    bondsDebt: number
    derivatives: number
    other: number
    inStockMaster: number
    activeInMaster: number
    inIndexMaster: number
  }
  cashRows: RawStockSummaryRow[]
  derivativeRows: RawStockSummaryRow[]
  rows: RawStockSummaryRow[]
}

interface RawStocksSummaryModalProps {
  open: boolean
  onClose: () => void
}

const IMPORTANCE_COLOR: Record<
  RawStockSummaryRow['importance'],
  'success' | 'info' | 'warning' | 'default'
> = {
  MUST_USE: 'success',
  LATER: 'info',
  CLEANUP: 'warning',
  IGNORE: 'default'
}

const formatNumber = (value: number) => Number(value || 0).toLocaleString('en-IN')

const KpiCard = ({ label, value, caption }: { label: string; value: number; caption?: string }) => (
  <Paper variant='outlined' sx={{ p: 3, height: '100%' }}>
    <Typography variant='caption' color='text.secondary'>
      {label}
    </Typography>
    <Typography variant='h6' sx={{ fontWeight: 700, mt: 0.5 }}>
      {formatNumber(value)}
    </Typography>
    {caption ? (
      <Typography variant='caption' color='text.secondary'>
        {caption}
      </Typography>
    ) : null}
  </Paper>
)

const SummaryTable = ({ rows }: { rows: RawStockSummaryRow[] }) => (
  <TableContainer component={Paper} variant='outlined'>
    <Table size='small' stickyHeader>
      <TableHead>
        <TableRow>
          <TableCell>Segment</TableCell>
          <TableCell>Asset Class</TableCell>
          <TableCell align='right'>Raw Count</TableCell>
          <TableCell align='right'>In Master / Index</TableCell>
          <TableCell align='right'>Active</TableCell>
          <TableCell>Examples</TableCell>
          <TableCell>Target Table</TableCell>
          <TableCell>Importance</TableCell>
          <TableCell sx={{ minWidth: 260 }}>Details</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={9} align='center'>
              <Typography variant='body2' color='text.secondary' sx={{ py: 3 }}>
                No rows found in rawstocks.
              </Typography>
            </TableCell>
          </TableRow>
        ) : (
          rows.map(row => {
            const linkedCount =
              row.in_index_master_count > 0
                ? `${formatNumber(row.in_index_master_count)} idx`
                : formatNumber(row.in_stock_master_count)
            const examples = [row.sample_1, row.sample_2].filter(Boolean).join(', ')

            return (
              <TableRow key={`${row.exch_seg}:${row.asset_class}`} hover>
                <TableCell sx={{ fontWeight: 600 }}>{row.exch_seg}</TableCell>
                <TableCell>{row.asset_class}</TableCell>
                <TableCell align='right' sx={{ fontWeight: 600 }}>
                  {formatNumber(row.total_count)}
                </TableCell>
                <TableCell align='right'>{linkedCount}</TableCell>
                <TableCell align='right'>{formatNumber(row.active_in_master_count)}</TableCell>
                <TableCell>
                  <Typography variant='caption' color='text.secondary' sx={{ fontFamily: 'monospace' }}>
                    {examples || '-'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant='caption'>{row.targetTable}</Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    size='small'
                    label={row.importanceLabel}
                    color={IMPORTANCE_COLOR[row.importance]}
                    variant={row.importance === 'MUST_USE' ? 'filled' : 'outlined'}
                  />
                </TableCell>
                <TableCell>
                  <Typography variant='caption' color='text.secondary'>
                    {row.description}
                  </Typography>
                </TableCell>
              </TableRow>
            )
          })
        )}
      </TableBody>
    </Table>
  </TableContainer>
)

const RawStocksSummaryModal = ({ open, onClose }: RawStocksSummaryModalProps) => {
  const [tab, setTab] = useState<'cash' | 'derivatives' | 'all'>('cash')

  const { data, error, isLoading, isValidating, mutate } = useSimpleSWR<RawStocksSummaryData>(
    open ? ENDURL.GET_RAW_STOCKS_SUMMARY : ''
  )

  const visibleRows =
    tab === 'cash'
      ? data?.cashRows ?? []
      : tab === 'derivatives'
      ? data?.derivativeRows ?? []
      : data?.rows ?? []

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='xl' scroll='paper'>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography variant='h6'>Raw Stocks Breakdown</Typography>
          <Typography variant='caption' color='text.secondary'>
            Live counts from rawstocks grouped by exchange segment and asset class
          </Typography>
        </Box>
        <Button size='small' variant='outlined' onClick={() => mutate()} disabled={isValidating}>
          {isValidating ? 'Refreshing...' : 'Refresh'}
        </Button>
      </DialogTitle>

      <DialogContent dividers>
        {(isLoading || isValidating) && <LinearProgress sx={{ mb: 3 }} />}

        {error ? (
          <Alert severity='error' sx={{ mb: 3 }}>
            {getErrorMessage(error)}
          </Alert>
        ) : null}

        {data ? (
          <>
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={6} sm={4} md={2}>
                <KpiCard label='Total Raw Rows' value={data.totals.totalRaw} />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <KpiCard
                  label='Cash Equities'
                  value={data.totals.cashEquities}
                  caption={`${formatNumber(data.totals.activeInMaster)} active in master`}
                />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <KpiCard
                  label='Spot Indices'
                  value={data.totals.spotIndices}
                  caption={`${formatNumber(data.totals.inIndexMaster)} in index_master`}
                />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <KpiCard label='Bonds / Debt' value={data.totals.bondsDebt} caption='Ignore' />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <KpiCard label='F&O / Derivatives' value={data.totals.derivatives} caption='Ignore for now' />
              </Grid>
              <Grid item xs={6} sm={4} md={2}>
                <KpiCard label='Other / MF / REIT' value={data.totals.other} />
              </Grid>
            </Grid>

            <Tabs
              value={tab}
              onChange={(_e, next) => setTab(next)}
              sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
            >
              <Tab value='cash' label={`Cash Equities & Indices (${data.cashRows.length})`} />
              <Tab value='derivatives' label={`Derivatives / Commodity / Currency (${data.derivativeRows.length})`} />
              <Tab value='all' label={`All (${data.rows.length})`} />
            </Tabs>

            <SummaryTable rows={visibleRows} />
          </>
        ) : null}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} variant='contained'>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default RawStocksSummaryModal
