import { useEffect, useState } from 'react'
import type { NextPage } from 'next'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Chip from '@mui/material/Chip'
import Alert from '@mui/material/Alert'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import TablePagination from '@mui/material/TablePagination'
import axiosInstance from 'src/api/axios/axiosBaseQuery'
import { ENDURL } from 'src/utils/constants/endurl.utils'

const LONG_TIMEOUT_MS = 5 * 60 * 1000

type BseAnnouncementRow = {
  id: number
  newsId: string
  newsDate: string
  company: string
  headline: string
  category: string
  pdfUrl: string
  matchStatus: 'matched' | 'unmatched' | 'pending'
  matchScore: number
  importantPointsText?: string
  pdfText?: string
}

const isoToday = () => {
  const d = new Date()

  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`
}

const BseNewsPage: NextPage = () => {
  const [fetchModalOpen, setFetchModalOpen] = useState(false)
  const [fetchDate, setFetchDate] = useState(isoToday())
  const [filterDate, setFilterDate] = useState(isoToday())
  const [category, setCategory] = useState('all')
  const [matchView, setMatchView] = useState<'matched' | 'unmatched' | 'all'>('matched')
  const [categories, setCategories] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [fetchingBse, setFetchingBse] = useState(false)
  const [rows, setRows] = useState<BseAnnouncementRow[]>([])
  const [totalRows, setTotalRows] = useState(0)
  const [matchedRows, setMatchedRows] = useState(0)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(50)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [selectedItem, setSelectedItem] = useState<BseAnnouncementRow | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryText, setSummaryText] = useState('')

  const loadCategories = async () => {
    try {
      const res = await axiosInstance.get(ENDURL.NEWS_BSE_CATEGORIES, { timeout: LONG_TIMEOUT_MS })
      const list: string[] = Array.isArray(res?.data?.data?.rows)
        ? res.data.data.rows.map((item: unknown) => String(item || '').trim()).filter(Boolean)
        : []
      setCategories(list)
    } catch {
      // non-blocking
    }
  }

  const loadList = async () => {
    try {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({
        limit: String(rowsPerPage),
        offset: String(page * rowsPerPage),
        date: filterDate,
        category,
        matchStatus: matchView
      })
      const res = await axiosInstance.get(`${ENDURL.NEWS_BSE_LIST}?${params.toString()}`, { timeout: LONG_TIMEOUT_MS })
      const data = res?.data?.data || {}
      const list = Array.isArray(data?.rows) ? data.rows : []
      setRows(
        list.map((item: Record<string, unknown>) => ({
          id: Number(item?.id || 0),
          newsId: String(item?.newsId || ''),
          newsDate: String(item?.newsDate || ''),
          company: String(item?.company || ''),
          headline: String(item?.headline || ''),
          category: String(item?.category || ''),
          pdfUrl: String(item?.pdfUrl || ''),
          matchStatus: String(item?.matchStatus || 'pending') as 'matched' | 'unmatched' | 'pending',
          matchScore: Number(item?.matchScore || 0),
          importantPointsText: String(item?.importantPointsText || '').trim()
        }))
      )
      setTotalRows(Number(data?.totalRows || 0))
      setMatchedRows(Number(data?.matchedRows || 0))
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string }
      setError(e?.response?.data?.message || e?.message || 'Failed to load BSE announcements')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    loadList()
  }, [filterDate, category, matchView, page, rowsPerPage])

  useEffect(() => {
    setPage(0)
  }, [filterDate, category, matchView])

  const handleFetchFromBse = async () => {
    try {
      setFetchingBse(true)
      setError('')
      setSuccess('')
      await axiosInstance.post(ENDURL.NEWS_BSE_FETCH, { date: fetchDate }, { timeout: LONG_TIMEOUT_MS })
      setFetchModalOpen(false)
      setFilterDate(fetchDate)
      setSuccess(`Fetched BSE corporate announcements for ${fetchDate}.`)
      await loadCategories()
      await loadList()
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string }
      setError(e?.response?.data?.message || e?.message || 'Failed to fetch from BSE')
    } finally {
      setFetchingBse(false)
    }
  }

  const handleOpenDetail = async (row: BseAnnouncementRow) => {
    setSelectedItem(row)
    setSummaryText(row.importantPointsText || '')
    setDetailOpen(true)
    try {
      setDetailLoading(true)
      const url = ENDURL.NEWS_BSE_ITEM.replace(':id', String(row.id))
      const res = await axiosInstance.get(url, { timeout: LONG_TIMEOUT_MS })
      const item = res?.data?.data
      if (item) {
        setSelectedItem(prev =>
          prev
            ? {
                ...prev,
                pdfText: String(item.pdfText || ''),
                importantPointsText: String(item.importantPointsText || '')
              }
            : prev
        )
        if (item.importantPointsText) {
          setSummaryText(String(item.importantPointsText))
        }
      }
    } catch {
      // non-blocking
    } finally {
      setDetailLoading(false)
    }
  }

  const handleSummarize = async () => {
    if (!selectedItem) return
    try {
      setSummaryLoading(true)
      setError('')
      const res = await axiosInstance.post(
        ENDURL.NEWS_NEW_APPROACH_SUMMARIZE,
        { newsId: selectedItem.id },
        { timeout: LONG_TIMEOUT_MS }
      )
      const points = String(res?.data?.data?.summaryPoints || '').trim()
      setSummaryText(points || 'No summary returned.')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string }
      setError(e?.response?.data?.message || e?.message || 'Unable to generate summary (ensure local Ollama is running)')
    } finally {
      setSummaryLoading(false)
    }
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent='space-between' alignItems={{ sm: 'center' }} spacing={2}>
              <div>
                <Typography variant='h5'>BSE Corporate Announcements</Typography>
                <Typography variant='body2' color='text.secondary'>
                  Official BSE corporate filings filtered for market-moving stock events (QIP, capacity expansion, results, preferential issue, orders).
                </Typography>
              </div>
              <Stack direction='row' spacing={2}>
                <Button variant='outlined' onClick={loadList} disabled={loading}>
                  Refresh
                </Button>
                <Button variant='contained' onClick={() => setFetchModalOpen(true)}>
                  Fetch BSE Feed
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      {error && (
        <Grid item xs={12}>
          <Alert severity='error' onClose={() => setError('')}>
            {error}
          </Alert>
        </Grid>
      )}
      {success && (
        <Grid item xs={12}>
          <Alert severity='success' onClose={() => setSuccess('')}>
            {success}
          </Alert>
        </Grid>
      )}

      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }} sx={{ mb: 3 }}>
              <TextField
                label='Announcement Date'
                type='date'
                size='small'
                value={filterDate}
                onChange={e => setFilterDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                select
                label='Category'
                size='small'
                value={category}
                onChange={e => setCategory(e.target.value)}
                sx={{ minWidth: 200 }}
              >
                <MenuItem value='all'>All Categories</MenuItem>
                {categories.map(cat => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label='Filter'
                size='small'
                value={matchView}
                onChange={e => setMatchView(e.target.value as 'matched' | 'unmatched' | 'all')}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value='matched'>Matched Only</MenuItem>
                <MenuItem value='all'>All Filings</MenuItem>
                <MenuItem value='unmatched'>Unmatched</MenuItem>
              </TextField>
              <Chip label={`Total: ${totalRows}`} variant='outlined' />
              <Chip label={`Matched: ${matchedRows}`} color='success' variant='outlined' />
            </Stack>

            <TableContainer component={Paper} variant='outlined'>
              <Table size='small'>
                <TableHead>
                  <TableRow>
                    <TableCell>Company</TableCell>
                    <TableCell>Headline</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Score</TableCell>
                    <TableCell align='right'>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align='center'>
                        <Typography variant='body2' color='text.secondary' sx={{ py: 4 }}>
                          {loading ? 'Loading BSE announcements...' : 'No announcements found for this filter.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    rows.map(row => (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ fontWeight: 600, minWidth: 180 }}>{row.company}</TableCell>
                        <TableCell>{row.headline}</TableCell>
                        <TableCell>
                          <Chip size='small' label={row.category || 'General'} />
                        </TableCell>
                        <TableCell>
                          <Chip
                            size='small'
                            label={`${row.matchStatus} (${row.matchScore})`}
                            color={row.matchStatus === 'matched' ? 'success' : 'default'}
                            variant='outlined'
                          />
                        </TableCell>
                        <TableCell align='right'>
                          <Stack direction='row' spacing={1} justifyContent='flex-end'>
                            {row.pdfUrl && (
                              <Button
                                size='small'
                                variant='outlined'
                                component='a'
                                href={row.pdfUrl}
                                target='_blank'
                                rel='noopener noreferrer'
                              >
                                PDF
                              </Button>
                            )}
                            <Button size='small' variant='contained' onClick={() => handleOpenDetail(row)}>
                              Inspect
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component='div'
              count={totalRows}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={e => {
                setRowsPerPage(Number(e.target.value) || 50)
                setPage(0)
              }}
              rowsPerPageOptions={[25, 50, 100]}
            />
          </CardContent>
        </Card>
      </Grid>

      <Dialog open={fetchModalOpen} onClose={() => setFetchModalOpen(false)} maxWidth='xs' fullWidth>
        <DialogTitle>Fetch BSE Announcements</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            margin='normal'
            label='Date'
            type='date'
            value={fetchDate}
            onChange={e => setFetchDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFetchModalOpen(false)}>Cancel</Button>
          <Button variant='contained' onClick={handleFetchFromBse} disabled={fetchingBse}>
            {fetchingBse ? 'Fetching...' : 'Fetch Now'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth='md' fullWidth>
        <DialogTitle>{selectedItem?.company || 'BSE Announcement'}</DialogTitle>
        <DialogContent dividers>
          <Typography variant='subtitle1' sx={{ fontWeight: 600, mb: 2 }}>
            {selectedItem?.headline}
          </Typography>
          <Stack direction='row' spacing={1} sx={{ mb: 2 }}>
            <Button variant='contained' size='small' onClick={handleSummarize} disabled={summaryLoading}>
              {summaryLoading ? 'Summarizing...' : 'Summarize Filing'}
            </Button>
            {selectedItem?.pdfUrl && (
              <Button
                variant='outlined'
                size='small'
                component='a'
                href={selectedItem.pdfUrl}
                target='_blank'
                rel='noopener noreferrer'
              >
                Open Original BSE PDF
              </Button>
            )}
          </Stack>
          {summaryText && (
            <Paper variant='outlined' sx={{ p: 2, mb: 2 }}>
              <Typography variant='subtitle2' sx={{ mb: 1 }}>
                Key Takeaways
              </Typography>
              <Typography variant='body2' sx={{ whiteSpace: 'pre-wrap' }}>
                {summaryText}
              </Typography>
            </Paper>
          )}
          <Typography variant='subtitle2' sx={{ mb: 1 }}>
            Extracted Filing Text
          </Typography>
          <Paper variant='outlined' sx={{ p: 2, maxHeight: 300, overflowY: 'auto' }}>
            <Typography variant='body2' color='text.secondary' sx={{ whiteSpace: 'pre-wrap' }}>
              {detailLoading
                ? 'Loading filing text...'
                : selectedItem?.pdfText || 'No PDF text extracted for this filing.'}
            </Typography>
          </Paper>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}

export default BseNewsPage
