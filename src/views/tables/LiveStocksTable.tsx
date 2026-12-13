import React, { useState, ChangeEvent, useEffect } from 'react'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableRow from '@mui/material/TableRow'
import TableHead from '@mui/material/TableHead'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TablePagination from '@mui/material/TablePagination'
import { Box, Button, Chip, Tooltip, Typography } from '@mui/material'
import Profit from '@mui/icons-material/TrendingUp'
import Loss from '@mui/icons-material/TrendingDown'
import NextLink from 'next/link'
import Link from '@mui/material/Link'

interface Column {
  id: 'srNo' | 'name' | 'classification' | 'liquidity' | 'token' | 'ltp' | 'open' | 'high' | 'low' | 'close' | 'status' | 'action'
  label: string
  minWidth?: number
  align?: 'left' | 'right' | 'center'
  format?: (value: number) => string
}

const columns: readonly Column[] = [
  { id: 'srNo', label: 'Sr. No.' },
  { id: 'name', label: 'Name', align: 'left', minWidth: 180 },
  { id: 'classification', label: 'Tier & Cap', align: 'left', minWidth: 165 },
  { id: 'liquidity', label: '20D Liquidity', align: 'left', minWidth: 145 },
  { id: 'token', label: 'Token', align: 'center' },
  { id: 'ltp', label: 'LTP', align: 'center' },
  { id: 'open', label: 'Open', align: 'center' },
  { id: 'high', label: 'High', align: 'center' },
  { id: 'low', label: 'Low', align: 'center' },
  { id: 'close', label: 'Close', align: 'center' },
  { id: 'status', label: 'Status', minWidth: 40, align: 'center' },
  { id: 'action', label: 'Action', minWidth: 210, align: 'center' }
]

export interface LiveStockRow {
  master_id?: string
  id: string
  name: string
  symbol: string
  token: string
  exchange: string
  ltp: number
  open: number
  high: number
  low: number
  close: number
  percentChange: number
  status: string
  hasHistoryData?: boolean
  historyDataFromDate?: string | null
  historyDataToDate?: string | null
  universe_tier?: string | null
  market_cap_category?: string | null
  market_cap_cr?: number | null
  traded_days_20d?: number | null
  avg_daily_turnover_20d?: number | null
  is_algo_tradable?: boolean
  screener_status?: string | null
}

const toDateOnly = (value?: string | null) => {
  const text = String(value || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null

  return text
}

const formatCapCr = (cap?: number | null) => {
  if (cap == null || !Number.isFinite(Number(cap)) || Number(cap) <= 0) return null
  const num = Number(cap)
  if (num >= 1000) return `Rs ${(num / 1000).toFixed(1)}k Cr`

  return `Rs ${num.toFixed(0)} Cr`
}

const formatTurnover = (turnover?: number | null) => {
  if (turnover == null || !Number.isFinite(Number(turnover))) return '-'
  const num = Number(turnover)
  if (num >= 1e7) return `Rs ${(num / 1e7).toFixed(2)} Cr/d`
  if (num >= 1e5) return `Rs ${(num / 1e5).toFixed(1)} L/d`

  return `Rs ${Math.round(num).toLocaleString('en-IN')}/d`
}

interface RawFormat {
  srNo: JSX.Element
  name: JSX.Element
  classification: JSX.Element
  liquidity: JSX.Element
  token: JSX.Element
  ltp: JSX.Element
  open: JSX.Element
  high: JSX.Element
  low: JSX.Element
  close: JSX.Element
  status: JSX.Element
  action: JSX.Element
}

const TableStickyHeader = ({
  rawStocksData,
  handleFetchHistory,
  handleViewEod,
  onReachEnd,
  hasMore,
  isLoadingMore,
  asOfDate
}: {
  rawStocksData: LiveStockRow[]
  handleFetchHistory: (stock: LiveStockRow) => void
  handleViewEod: (id: string) => void
  onReachEnd: () => void
  hasMore: boolean
  isLoadingMore: boolean
  asOfDate: string
}) => {
  const [page, setPage] = useState<number>(0)
  const [rowsPerPage, setRowsPerPage] = useState<number>(10)
  const [formattedRows, setFormattedRows] = useState<RawFormat[]>([])

  useEffect(() => {
    const temp: RawFormat[] = rawStocksData.map(
      (
        row: LiveStockRow,
        index: number
      ) => {
        const {
          name,
          symbol,
          token,
          exchange,
          ltp,
          open,
          high,
          low,
          close,
          percentChange,
          master_id,
          hasHistoryData,
          historyDataFromDate,
          historyDataToDate,
          universe_tier,
          market_cap_category,
          market_cap_cr,
          traded_days_20d,
          avg_daily_turnover_20d,
          is_algo_tradable,
          screener_status
        } = row

        const normalizedAsOfDate = toDateOnly(asOfDate)
        const normalizedHistoryToDate = toDateOnly(historyDataToDate)
        const isHistoryUpToAsOf =
          Boolean(hasHistoryData) &&
          Boolean(normalizedHistoryToDate) &&
          Boolean(normalizedAsOfDate) &&
          normalizedHistoryToDate! >= normalizedAsOfDate!

        const tierLabel = universe_tier || 'CORE_EQUITY'
        const capLabel = market_cap_category || 'UNKNOWN'
        const capCrText = formatCapCr(market_cap_cr)

        return {
          srNo: <Typography>{index + 1}</Typography>,
          name: (
            <NextLink
              href={{
                pathname: `/stock-fundamental/${encodeURIComponent(symbol || name)}`
              }}
              passHref
            >
              <Link
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'start'
                }}
              >
                <Typography fontWeight={600}>{name}</Typography>
                <Typography variant='caption'>{symbol}</Typography>
              </Link>
            </NextLink>
          ),
          classification: (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, alignItems: 'flex-start' }}>
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                <Chip
                  label={tierLabel}
                  size='small'
                  color={tierLabel === 'CORE_EQUITY' ? 'primary' : tierLabel === 'ETF' ? 'info' : 'default'}
                  variant='outlined'
                />
                {capLabel !== 'UNKNOWN' && (
                  <Chip
                    label={capLabel.replace('_CAP', '')}
                    size='small'
                    color={
                      capLabel === 'LARGE_CAP'
                        ? 'success'
                        : capLabel === 'MID_CAP'
                          ? 'secondary'
                          : 'warning'
                    }
                    variant='outlined'
                  />
                )}
              </Box>
              <Typography variant='caption' color='text.secondary'>
                {capCrText ? `MCap: ${capCrText}` : 'MCap: -'} | Screener: {screener_status || 'PENDING'}
              </Typography>
            </Box>
          ),
          liquidity: (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
              <Chip
                label={is_algo_tradable ? 'Algo Eligible' : 'Not Filtered'}
                size='small'
                color={is_algo_tradable ? 'success' : 'default'}
                variant={is_algo_tradable ? 'filled' : 'outlined'}
              />
              <Typography variant='caption' color='text.secondary'>
                {traded_days_20d != null ? `${traded_days_20d}/20d` : '-'} | {formatTurnover(avg_daily_turnover_20d)}
              </Typography>
            </Box>
          ),
          token: (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'start' }}>
              <Typography>{token}</Typography>
              <Typography variant='caption'>{exchange}</Typography>
            </div>
          ),
          ltp: <Typography>{ltp}</Typography>,
          open: <Typography>{open}</Typography>,
          high: <Typography>{high}</Typography>,
          low: <Typography>{low}</Typography>,
          close: <Typography>{close}</Typography>,
          status: percentChange > 0 ? <Profit color='success' /> : <Loss color='error' />,
          action: (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
              {isHistoryUpToAsOf ? (
                <Tooltip
                  title={`History: ${historyDataFromDate || '-'} to ${historyDataToDate || '-'} (As Of ${asOfDate})`}
                  arrow
                  placement='top'
                >
                  <Chip label='History Ready' size='small' color='success' variant='outlined' />
                </Tooltip>
              ) : (
                <>
                  {hasHistoryData && (
                    <Tooltip
                      title={`History: ${historyDataFromDate || '-'} to ${historyDataToDate || '-'} (As Of ${asOfDate})`}
                      arrow
                      placement='top'
                    >
                      <Chip
                        label={`Till ${historyDataToDate || 'No data'}`}
                        size='small'
                        color='warning'
                        variant='outlined'
                      />
                    </Tooltip>
                  )}
                  <Button
                    variant='contained'
                    size='small'
                    color='primary'
                    style={{ color: '#ffffff' }}
                    onClick={() => handleFetchHistory(row)}
                  >
                    {hasHistoryData ? 'Fetch Missing' : 'Fetch EOD'}
                  </Button>
                </>
              )}
              <Button
                variant='outlined'
                size='small'
                onClick={() => master_id && handleViewEod(master_id)}
              >
                View EOD
              </Button>
            </div>
          )
        }
      }
    )
    setFormattedRows(temp)
  }, [asOfDate, rawStocksData])

  useEffect(() => {
    const totalPages = Math.max(1, Math.ceil(rawStocksData.length / rowsPerPage))
    if (page > totalPages - 1) {
      setPage(0)
    }
  }, [page, rawStocksData.length, rowsPerPage])

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage)
    const totalPages = Math.max(1, Math.ceil(rawStocksData.length / rowsPerPage))
    if (newPage >= totalPages - 1 && hasMore && !isLoadingMore) {
      onReachEnd()
    }
  }

  const handleChangeRowsPerPage = (event: ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(+event.target.value)
    setPage(0)
  }

  return (
    <Paper sx={{ width: '100%', overflow: 'hidden' }}>
      <TableContainer sx={{ maxHeight: 520 }}>
        <Table stickyHeader aria-label='sticky table'>
          <TableHead>
            <TableRow>
              {columns.map(column => (
                <TableCell key={column.id} align={column.align} sx={{ minWidth: column.minWidth }}>
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {formattedRows.length > 0 ? (
              formattedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((row, index) => {
                return (
                  <TableRow hover role='checkbox' tabIndex={-1} key={index}>
                    {columns.map(column => (
                      <TableCell key={column.id} align={column.align}>
                        {row[column.id]}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            ) : (
              <TableRow hover role='checkbox' tabIndex={-1} key='noData'>
                <TableCell colSpan={12} align='center' sx={{ fontSize: '1.25rem' }}>
                  No Data Found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        rowsPerPageOptions={[10, 25, 100]}
        component='div'
        count={rawStocksData.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
      />
    </Paper>
  )
}

export default TableStickyHeader
