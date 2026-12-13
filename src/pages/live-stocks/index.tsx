// ** MUI Imports
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import CardHeader from '@mui/material/CardHeader'

// ** Demo Components Imports
import LiveStocksTable, { LiveStockRow } from 'src/views/tables/LiveStocksTable'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField
} from '@mui/material'
import { Magnify } from 'mdi-material-ui'
import { useMutationSWR, usePaginatedSWR } from 'src/hooks/swr/swrhooks'
import { ENDURL } from 'src/utils/constants/endurl.utils'
import { useSnackbar } from 'src/layouts/components/SnackbarContext'
import { mutate } from 'swr'
import { useRouter } from 'next/router'
import MarketOverviewBanner from 'src/components/page/MarketOverviewBanner'
import { useDebounce } from 'src/utils/useDebounce'
import { useAppDispatch, useAppSelector } from 'src/store/hooks'
import { setLiveStocksSnapshot } from 'src/store/slices/liveStocks.slice'
import { useAsOfDate } from 'src/contexts/AsOfDateContext'
import axiosInstance from 'src/api/axios/axiosBaseQuery'

interface MarketIndexItem {
  id: number | string
  symbol: string
  name: string
  exchange: string
  token?: string | null
  category?: string | null
  is_active?: boolean
  history_range?: string | null
  eod_history_status?: string | null
  ltp?: number | string
  open?: number | string
  high?: number | string
  low?: number | string
  close?: number | string
  prev_close?: number | string
  percent_change?: number | string
}

const FEATURED_INDEX_SYMBOLS = new Set([
  'NIFTY50',
  'SENSEX',
  'INDIAVIX',
  'NIFTYBANK',
  'NIFTY500',
  'NIFTYMIDCAP150',
  'NIFTYSMLCAP250'
])

const normalizeIndexKey = (val?: string | null) =>
  String(val || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')

const toDateOnly = (value?: string | null) => {
  const text = String(value || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null

  return text
}

const addDaysToIsoDate = (value: string, days: number) => {
  const base = new Date(`${value}T00:00:00`)
  if (Number.isNaN(base.getTime())) return value
  base.setDate(base.getDate() + days)

  return base.toISOString().slice(0, 10)
}

interface FetchEodResponse {
  count: number
}

const LiveStocks = () => {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const liveStocksCache = useAppSelector(state => state.liveStocks)
  const pageSize = 50
  const getSafeNextPage = (stocksCount: number) => Math.max(1, Math.floor(stocksCount / pageSize) + 1)

  const [viewMode, setViewMode] = useState<'equities' | 'indices'>('equities')
  const [tierFilter, setTierFilter] = useState<string>('ALL')
  const [capFilter, setCapFilter] = useState<string>('ALL')
  const [algoOnly, setAlgoOnly] = useState<boolean>(false)

  const [indices, setIndices] = useState<MarketIndexItem[]>([])
  const [isIndicesLoading, setIsIndicesLoading] = useState<boolean>(false)
  const [syncingIndexSymbol, setSyncingIndexSymbol] = useState<string | null>(null)

  const [apiPage, setApiPage] = useState<number>(
    getSafeNextPage(Array.isArray(liveStocksCache.stocks) ? liveStocksCache.stocks.length : 0)
  )
  const [allStocks, setAllStocks] = useState<LiveStockRow[]>(
    liveStocksCache.searchKey === '' ? (liveStocksCache.stocks as LiveStockRow[]) : []
  )
  const [hasMore, setHasMore] = useState<boolean>(liveStocksCache.hasMore)
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false)
  const [searchValue, setSearchValue] = useState<string>('')
  const debouncedSearchValue = useDebounce(searchValue, 400)
  const lastFilterKeyRef = useRef<string | null>(null)

  const [historyForm, setHistoryForm] = useState<{
    open: boolean
    masterId: string
    stockName: string
    fromDate: string
    toDate: string
  }>({
    open: false,
    masterId: '',
    stockName: '',
    fromDate: '2011-01-01',
    toDate: new Date().toISOString().slice(0, 10)
  })
  const { showSnackbar } = useSnackbar()
  const { asOfDate } = useAsOfDate()

  useEffect(() => {
    if (typeof window === 'undefined') return
    window.localStorage.removeItem('run4dream-live-stocks-cache')
  }, [])

  const loadIndices = useCallback(async () => {
    try {
      setIsIndicesLoading(true)
      const res = await axiosInstance.get(ENDURL.GET_INDICES)
      const rows: MarketIndexItem[] = Array.isArray(res?.data?.data) ? res.data.data : []
      setIndices(rows)
    } catch (e: any) {
      showSnackbar(e?.response?.data?.message || 'Failed to load market indices', 'error')
    } finally {
      setIsIndicesLoading(false)
    }
  }, [showSnackbar])

  useEffect(() => {
    loadIndices()
  }, [loadIndices])

  const { data: apiData, isLoading } = usePaginatedSWR<LiveStockRow[]>(ENDURL.GET_ALL_ACTIVE_STOCKS, {
    page: apiPage,
    pageSize,
    search: debouncedSearchValue,
    tier: tierFilter !== 'ALL' ? tierFilter : undefined,
    capCategory: capFilter !== 'ALL' ? capFilter : undefined,
    algoOnly: algoOnly ? 'true' : undefined,
    debounceMs: 0
  })

  useEffect(() => {
    if (!apiData) return

    const currentStocks = allStocks
    const nextStocks =
      apiPage === 1
        ? apiData
        : (() => {
            const existing = new Set(currentStocks.map(item => String(item.id)))
            const next = [...currentStocks]
            for (const row of apiData) {
              const key = String(row.id)
              if (!existing.has(key)) {
                next.push(row)
                existing.add(key)
              }
            }

            return next
          })()

    setAllStocks(nextStocks)
    setHasMore(apiData.length === pageSize)

    if (tierFilter === 'ALL' && capFilter === 'ALL' && !algoOnly) {
      dispatch(
        setLiveStocksSnapshot({
          searchKey: debouncedSearchValue,
          stocks: nextStocks,
          nextPage: apiData.length === pageSize ? apiPage + 1 : apiPage,
          hasMore: apiData.length === pageSize
        })
      )
    }
    setIsLoadingMore(false)
  }, [apiData, apiPage, pageSize, debouncedSearchValue, tierFilter, capFilter, algoOnly, dispatch])

  const { trigger: triggerEodFetch } = useMutationSWR<
    FetchEodResponse,
    { master_id: string; fromDate: string; toDate: string }
  >(ENDURL.FETCH_EOD_BY_RANGE_CHUNKED)

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(event.target.value)
  }

  useEffect(() => {
    const filterKey = `${debouncedSearchValue}|${tierFilter}|${capFilter}|${algoOnly}`
    if (lastFilterKeyRef.current === filterKey) {
      return
    }
    lastFilterKeyRef.current = filterKey

    const isDefaultFilters = tierFilter === 'ALL' && capFilter === 'ALL' && !algoOnly
    const cacheMatchesSearch = isDefaultFilters && liveStocksCache.searchKey === debouncedSearchValue
    const cachedStocks = Array.isArray(liveStocksCache.stocks) ? (liveStocksCache.stocks as LiveStockRow[]) : []

    if (cacheMatchesSearch && cachedStocks.length) {
      setApiPage(getSafeNextPage(cachedStocks.length))
      setAllStocks(cachedStocks)
      setHasMore(liveStocksCache.hasMore)
    } else {
      setApiPage(1)
      setAllStocks([])
      setHasMore(true)
    }

    setIsLoadingMore(false)
  }, [debouncedSearchValue, tierFilter, capFilter, algoOnly])

  const handleFetchNextPage = () => {
    if (isLoading || isLoadingMore || !hasMore) return
    setIsLoadingMore(true)
    setApiPage(prev => prev + 1)
  }

  const handleOpenHistoryForm = (stock: LiveStockRow) => {
    const normalizedAsOfDate = toDateOnly(asOfDate) || new Date().toISOString().slice(0, 10)
    const latestHistoryDate = toDateOnly(stock.historyDataToDate)
    const defaultFromDate = latestHistoryDate ? addDaysToIsoDate(latestHistoryDate, 1) : '2011-01-01'
    const fromDate = defaultFromDate > normalizedAsOfDate ? normalizedAsOfDate : defaultFromDate

    setHistoryForm({
      open: true,
      masterId: stock.master_id || stock.id,
      stockName: stock.name,
      fromDate,
      toDate: normalizedAsOfDate
    })
  }

  const handleViewEod = (id: string) => {
    router.push(`/eod-graph?master_id=${id}`)
  }

  const handleViewIndexEod = (symbol: string) => {
    router.push(`/eod-graph?index_symbol=${encodeURIComponent(symbol)}`)
  }

  const handleSyncIndexEod = async (item: MarketIndexItem) => {
    try {
      setSyncingIndexSymbol(item.symbol)
      const res = await axiosInstance.post(ENDURL.POST_SYNC_INDEX_EOD, {
        symbol: item.symbol,
        exchange: item.exchange
      })
      const upserted = res?.data?.data?.upserted ?? 0
      showSnackbar(`Synced ${item.symbol}: ${upserted} candles upserted`, 'success')
      await loadIndices()
    } catch (e: any) {
      showSnackbar(e?.response?.data?.message || `Failed to sync ${item.symbol}`, 'error')
    } finally {
      setSyncingIndexSymbol(null)
    }
  }

  const handleCloseHistoryForm = () => {
    setHistoryForm(prev => ({ ...prev, open: false }))
  }

  const handleHistoryDateChange = (field: 'fromDate' | 'toDate', value: string) => {
    setHistoryForm(prev => ({ ...prev, [field]: value }))
  }

  const handleContinueHistoryFetch = async () => {
    const { masterId, fromDate, toDate } = historyForm
    if (!masterId) return
    if (!fromDate || !toDate) {
      showSnackbar('Please select both from and to dates', 'error')

      return
    }
    if (fromDate > toDate) {
      showSnackbar('From date must be before or equal to to date', 'error')

      return
    }

    const res = await triggerEodFetch({ master_id: masterId, fromDate, toDate })
    showSnackbar(`EOD fetched: ${res?.count || 0} candles`, 'success')
    handleCloseHistoryForm()
    mutate([
      ENDURL.GET_ALL_ACTIVE_STOCKS,
      {
        page: 1,
        pageSize,
        search: debouncedSearchValue,
        tier: tierFilter !== 'ALL' ? tierFilter : undefined,
        capCategory: capFilter !== 'ALL' ? capFilter : undefined,
        algoOnly: algoOnly ? 'true' : undefined
      }
    ])
  }

  const featuredIndices = useMemo(
    () => indices.filter(item => FEATURED_INDEX_SYMBOLS.has(normalizeIndexKey(item.symbol))),
    [indices]
  )

  const filteredIndices = useMemo(() => {
    const needle = normalizeIndexKey(searchValue)
    if (!needle) return indices

    return indices.filter(
      item =>
        normalizeIndexKey(item.symbol).includes(needle) ||
        normalizeIndexKey(item.name).includes(needle) ||
        String(item.token || '').includes(searchValue.trim())
    )
  }, [indices, searchValue])

  const mergedStocksData = allStocks ?? []

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <MarketOverviewBanner
          trackedCount={viewMode === 'indices' ? filteredIndices.length : mergedStocksData.length}
          scopeLabel={searchValue || tierFilter !== 'ALL' || capFilter !== 'ALL' || algoOnly ? 'Filtered' : 'All'}
          onPrimaryAction={() => router.push('/portfolio-stocks')}
        />
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardHeader
            title='Benchmark & Broad Market Indices'
            subheader='Tracked in index_master / index_eod (SENSEX, Nifty 50, India VIX, Midcap & Smallcap)'
            action={
              <Button size='small' variant='outlined' onClick={loadIndices} disabled={isIndicesLoading}>
                Refresh Indices
              </Button>
            }
          />
          <CardContent>
            {isIndicesLoading && !indices.length ? (
              <LinearProgress />
            ) : (
              <Grid container spacing={3}>
                {(featuredIndices.length ? featuredIndices : indices.slice(0, 6)).map(item => {
                  const pct = Number(item.percent_change || 0)
                  const closePrice = Number(item.close || item.ltp || 0)
                  const hasEod = item.eod_history_status === 'HAS_EOD_DATA'

                  return (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={`${item.exchange}-${item.id}`}>
                      <Card variant='outlined'>
                        <CardContent sx={{ p: 3 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant='subtitle2' fontWeight={700}>
                              {item.symbol}
                            </Typography>
                            <Chip label={item.exchange} size='small' variant='outlined' />
                          </Box>
                          <Typography variant='h6' fontWeight={700}>
                            {closePrice > 0 ? closePrice.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '-'}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 0.5, mb: 1.5 }}>
                            <Chip
                              label={`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`}
                              size='small'
                              color={pct > 0 ? 'success' : pct < 0 ? 'error' : 'default'}
                              variant='outlined'
                            />
                            <Chip
                              label={hasEod ? 'EOD Ready' : 'Pending EOD'}
                              size='small'
                              color={hasEod ? 'success' : 'warning'}
                              variant='outlined'
                            />
                          </Box>
                          <Typography variant='caption' color='text.secondary' display='block' sx={{ mb: 1.5 }}>
                            Range: {item.history_range || 'Not synced yet'}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              size='small'
                              variant='outlined'
                              onClick={() => handleViewIndexEod(item.symbol)}
                              disabled={!hasEod}
                            >
                              View Chart
                            </Button>
                            <Button
                              size='small'
                              variant='contained'
                              onClick={() => handleSyncIndexEod(item)}
                              disabled={syncingIndexSymbol === item.symbol}
                            >
                              {syncingIndexSymbol === item.symbol ? 'Syncing...' : 'Sync 15Y EOD'}
                            </Button>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  )
                })}
              </Grid>
            )}
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size='small'
            label='Search symbol, name, or token'
            placeholder={viewMode === 'indices' ? 'e.g. NIFTY50, SENSEX, VIX' : 'e.g. RELIANCE, TCS, INFY'}
            sx={{ minWidth: 280, '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            value={searchValue}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <Magnify fontSize='small' />
                </InputAdornment>
              )
            }}
          />

          {viewMode === 'equities' && (
            <>
              <TextField
                select
                size='small'
                label='Universe Tier'
                value={tierFilter}
                onChange={e => setTierFilter(e.target.value)}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value='ALL'>All Active Tiers</MenuItem>
                <MenuItem value='CORE_EQUITY'>Core Equities</MenuItem>
                <MenuItem value='SME_T2T_WATCH'>SME / T2T Watch</MenuItem>
                <MenuItem value='ETF'>ETFs</MenuItem>
              </TextField>

              <TextField
                select
                size='small'
                label='Market Cap'
                value={capFilter}
                onChange={e => setCapFilter(e.target.value)}
                sx={{ minWidth: 170 }}
              >
                <MenuItem value='ALL'>All Caps</MenuItem>
                <MenuItem value='LARGE_CAP'>Large Cap</MenuItem>
                <MenuItem value='MID_CAP'>Mid Cap</MenuItem>
                <MenuItem value='SMALL_CAP'>Small Cap</MenuItem>
                <MenuItem value='MICRO_CAP'>Micro Cap</MenuItem>
                <MenuItem value='UNKNOWN'>Cap Pending</MenuItem>
              </TextField>

              <FormControlLabel
                control={<Switch checked={algoOnly} onChange={e => setAlgoOnly(e.target.checked)} />}
                label='Algo Tradable Only'
              />
            </>
          )}
        </Box>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3, pt: 1 }}>
            <Tabs value={viewMode} onChange={(_, val) => setViewMode(val)}>
              <Tab value='equities' label={`Equities & ETFs (${mergedStocksData.length})`} />
              <Tab value='indices' label={`All Market Indices (${filteredIndices.length})`} />
            </Tabs>
          </Box>

          {viewMode === 'equities' ? (
            isLoading && !allStocks.length ? (
              <LinearProgress color='primary' />
            ) : (
              <>
                {(isLoading || isLoadingMore) && <LinearProgress color='primary' />}
                <LiveStocksTable
                  rawStocksData={mergedStocksData ?? []}
                  handleFetchHistory={handleOpenHistoryForm}
                  handleViewEod={handleViewEod}
                  hasMore={hasMore}
                  isLoadingMore={isLoadingMore}
                  onReachEnd={handleFetchNextPage}
                  asOfDate={asOfDate}
                />
              </>
            )
          ) : (
            <TableContainer sx={{ maxHeight: 540 }}>
              <Table stickyHeader size='small'>
                <TableHead>
                  <TableRow>
                    <TableCell>Symbol</TableCell>
                    <TableCell>Exchange</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Token</TableCell>
                    <TableCell align='right'>Close / LTP</TableCell>
                    <TableCell align='right'>% Change</TableCell>
                    <TableCell>History Range</TableCell>
                    <TableCell align='center'>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredIndices.length ? (
                    filteredIndices.map(item => {
                      const pct = Number(item.percent_change || 0)
                      const closeVal = Number(item.close || item.ltp || 0)
                      const hasEod = item.eod_history_status === 'HAS_EOD_DATA'

                      return (
                        <TableRow hover key={`${item.exchange}-${item.id}`}>
                          <TableCell>
                            <Typography fontWeight={600}>{item.symbol}</Typography>
                            <Typography variant='caption' color='text.secondary'>
                              {item.name}
                            </Typography>
                          </TableCell>
                          <TableCell>{item.exchange}</TableCell>
                          <TableCell>
                            <Chip label={item.category || 'INDEX'} size='small' variant='outlined' />
                          </TableCell>
                          <TableCell>{item.token || '-'}</TableCell>
                          <TableCell align='right'>
                            {closeVal > 0 ? closeVal.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '-'}
                          </TableCell>
                          <TableCell align='right'>
                            <Chip
                              label={`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`}
                              size='small'
                              color={pct > 0 ? 'success' : pct < 0 ? 'error' : 'default'}
                              variant='outlined'
                            />
                          </TableCell>
                          <TableCell>{item.history_range || 'Not synced'}</TableCell>
                          <TableCell align='center'>
                            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                              <Button
                                size='small'
                                variant='contained'
                                onClick={() => handleSyncIndexEod(item)}
                                disabled={syncingIndexSymbol === item.symbol}
                              >
                                {syncingIndexSymbol === item.symbol ? 'Syncing...' : 'Sync 15Y EOD'}
                              </Button>
                              <Button
                                size='small'
                                variant='outlined'
                                onClick={() => handleViewIndexEod(item.symbol)}
                                disabled={!hasEod}
                              >
                                View EOD
                              </Button>
                            </Box>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} align='center'>
                        No matching indices found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      </Grid>

      <Dialog open={historyForm.open} onClose={handleCloseHistoryForm} fullWidth maxWidth='xs'>
        <DialogTitle>Fetch EOD History</DialogTitle>
        <DialogContent>
          <TextField
            margin='dense'
            label='Stock'
            fullWidth
            value={historyForm.stockName}
            InputProps={{ readOnly: true }}
          />
          <TextField
            margin='dense'
            label='From Date'
            type='date'
            fullWidth
            value={historyForm.fromDate}
            onChange={e => handleHistoryDateChange('fromDate', e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            margin='dense'
            label='To Date'
            type='date'
            fullWidth
            value={historyForm.toDate}
            onChange={e => handleHistoryDateChange('toDate', e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseHistoryForm} color='inherit'>
            Cancel
          </Button>
          <Button onClick={handleContinueHistoryFetch} variant='contained'>
            Continue
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}

export default LiveStocks
