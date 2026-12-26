import { useState } from 'react'
import {
  Box,
  Card,
  CardHeader,
  Chip,
  Collapse,
  Divider,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material'
import { ChevronDown, ChevronUp } from 'mdi-material-ui'

export interface PeerColumnDef {
  key: string
  label: string
  unit?: string
  tooltip?: string
  isStandard?: boolean
}

export interface PeerKpiValue {
  key?: string
  label?: string
  unit?: string
  tooltip?: string
  value?: string | null
  subtitle?: string | null
  sourceDate?: string | null
}

export interface PrimaryPeerRow {
  name: string
  badge?: string | null
  summary?: string | null
  url?: string | null
  kpis?: PeerKpiValue[]
  standard?: Record<string, string | null>
  standard_values?: Array<string | null>
}

export interface OtherPeerRow {
  name: string
  url?: string | null
  standard?: Record<string, string | null>
  standard_values?: Array<string | null>
}

export interface StructuredPeersData {
  title?: string
  sector_label?: string | null
  columns?: PeerColumnDef[]
  headers?: string[]
  header_tooltips?: string[]
  standard_headers?: string[]
  standard_tooltips?: string[]
  primary_peers?: PrimaryPeerRow[]
  other_peers?: OtherPeerRow[]
  main_table?: {
    title?: string
    headers?: string[]
    rows?: Array<Array<string | number | null>>
  } | null
}

interface PeersComparisonCardProps {
  peers?: StructuredPeersData | null
  currentSymbol?: string
}

const isNegativePercent = (val?: string | number | null) => {
  if (val === null || val === undefined) return false
  const s = String(val).trim()
  return s.startsWith('-') && s.endsWith('%')
}

const isPositivePercent = (val?: string | number | null) => {
  if (val === null || val === undefined) return false
  const s = String(val).trim()
  if (!s.endsWith('%') || s.startsWith('-') || s === '0%') return false
  const num = Number(s.replace(/[% ,]/g, ''))
  return Number.isFinite(num) && num > 0
}

const formatCellText = (val?: string | number | null) => {
  if (val === null || val === undefined) return '—'
  const s = String(val).trim()
  return s === '' ? '—' : s
}

const isCurrentCompany = (peerName: string, currentSymbol?: string) => {
  if (!currentSymbol || !peerName) return false
  const cleanPeer = peerName.toLowerCase().replace(/[^a-z0-9]/g, '')
  const cleanSym = currentSymbol.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (!cleanPeer || !cleanSym) return false
  return cleanSym.includes(cleanPeer) || cleanPeer.includes(cleanSym.replace(/ltd|limited|eq$/g, ''))
}

const GrowthValueCell = ({ value }: { value?: string | number | null }) => {
  const text = formatCellText(value)
  const color = isNegativePercent(value)
    ? 'error.main'
    : isPositivePercent(value)
    ? 'success.main'
    : 'text.primary'

  return (
    <Typography
      variant='body2'
      sx={{
        fontWeight: isNegativePercent(value) || isPositivePercent(value) ? 600 : 400,
        color,
        whiteSpace: 'nowrap'
      }}
    >
      {text}
    </Typography>
  )
}

const PrimaryPeerItem = ({
  peer,
  kpiCols,
  stdCols,
  highlighted
}: {
  peer: PrimaryPeerRow
  kpiCols: PeerColumnDef[]
  stdCols: PeerColumnDef[]
  highlighted: boolean
}) => {
  const [expanded, setExpanded] = useState(false)
  const hasSummary = Boolean(peer.summary && peer.summary.trim())

  return (
    <>
      <TableRow
        hover
        sx={{
          bgcolor: highlighted ? 'action.hover' : undefined,
          '& td': { verticalAlign: 'middle' }
        }}
      >
        <TableCell
          sx={{
            position: 'sticky',
            left: 0,
            zIndex: 1,
            bgcolor: highlighted ? 'action.hover' : 'background.paper',
            minWidth: 210,
            maxWidth: 260,
            borderRight: 1,
            borderColor: 'divider'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant='body2' sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                {peer.name}
              </Typography>
              {peer.badge ? (
                <Chip
                  label={peer.badge}
                  size='small'
                  variant='outlined'
                  color={highlighted ? 'primary' : 'default'}
                  sx={{ mt: 0.75, height: 20, fontSize: '0.68rem' }}
                />
              ) : null}
            </Box>
            {hasSummary ? (
              <Tooltip title={expanded ? 'Hide summary' : 'Read comparison summary'}>
                <IconButton size='small' onClick={() => setExpanded(prev => !prev)} sx={{ p: 0.5 }}>
                  {expanded ? <ChevronUp fontSize='small' /> : <ChevronDown fontSize='small' />}
                </IconButton>
              </Tooltip>
            ) : null}
          </Box>
        </TableCell>

        {kpiCols.map((col, idx) => {
          const kpi = peer.kpis?.[idx]
          const valueText = formatCellText(kpi?.value)
          const tipLines = [kpi?.subtitle || col.tooltip, kpi?.sourceDate].filter(Boolean).join(' · ')

          return (
            <TableCell key={`${peer.name}-kpi-${col.key}-${idx}`} align='right' sx={{ whiteSpace: 'nowrap' }}>
              <Tooltip title={tipLines || col.label} arrow>
                <Box sx={{ display: 'inline-block' }}>
                  <Typography variant='body2' sx={{ fontWeight: valueText === '—' ? 400 : 600 }}>
                    {valueText}
                  </Typography>
                  {kpi?.sourceDate ? (
                    <Typography variant='caption' color='text.secondary' display='block' sx={{ fontSize: '0.65rem' }}>
                      {kpi.sourceDate}
                    </Typography>
                  ) : null}
                </Box>
              </Tooltip>
            </TableCell>
          )
        })}

        {stdCols.map((col, idx) => {
          const val = peer.standard?.[col.label] ?? peer.standard_values?.[idx] ?? null
          const isGrowth = /var|roce|div/i.test(col.label)

          return (
            <TableCell key={`${peer.name}-std-${col.key}-${idx}`} align='right' sx={{ whiteSpace: 'nowrap' }}>
              {isGrowth ? (
                <GrowthValueCell value={val} />
              ) : (
                <Typography variant='body2'>{formatCellText(val)}</Typography>
              )}
            </TableCell>
          )
        })}
      </TableRow>

      {hasSummary ? (
        <TableRow>
          <TableCell colSpan={1 + kpiCols.length + stdCols.length} sx={{ py: 0, borderBottom: expanded ? 1 : 0, borderColor: 'divider' }}>
            <Collapse in={expanded} timeout='auto' unmountOnExit>
              <Box sx={{ px: 2, py: 1.5, bgcolor: 'action.selected', borderRadius: 1, my: 1 }}>
                <Typography variant='caption' color='text.secondary' sx={{ lineHeight: 1.5 }}>
                  {peer.summary}
                </Typography>
              </Box>
            </Collapse>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  )
}

const PeersComparisonCard = ({ peers, currentSymbol }: PeersComparisonCardProps) => {
  if (!peers) return null

  const columns = Array.isArray(peers.columns) ? peers.columns : []
  const primaryPeers = Array.isArray(peers.primary_peers) ? peers.primary_peers : []
  const otherPeers = Array.isArray(peers.other_peers) ? peers.other_peers : []

  // Fallback for legacy un-migrated snapshots
  const hasStructured = primaryPeers.length > 0 || otherPeers.length > 0
  if (!hasStructured) {
    const legacyHeaders = peers.main_table?.headers || []
    const legacyRows = peers.main_table?.rows || []
    if (!legacyHeaders.length || !legacyRows.length) return null

    return (
      <Card>
        <CardHeader title='Peer Benchmark' titleTypographyProps={{ variant: 'h6', color: 'primary' }} />
        <TableContainer component={Paper} elevation={0} sx={{ overflowX: 'auto' }}>
          <Table size='small'>
            <TableHead>
              <TableRow>
                {legacyHeaders.map((h, i) => (
                  <TableCell key={`${h}-${i}`} align={i === 0 ? 'left' : 'right'} sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {legacyRows.map((row, rIdx) => (
                <TableRow key={`legacy-peer-${rIdx}`} hover>
                  {row.map((cell, cIdx) => (
                    <TableCell key={`legacy-cell-${rIdx}-${cIdx}`} align={cIdx === 0 ? 'left' : 'right'} sx={{ whiteSpace: cIdx === 0 ? 'normal' : 'nowrap' }}>
                      {formatCellText(cell)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    )
  }

  const kpiCols = columns.slice(1).filter(c => !c.isStandard)
  const stdCols = columns.filter(c => c.isStandard)
  const standardHeaders: PeerColumnDef[] = stdCols.length
    ? stdCols
    : (peers.standard_headers || []).map((label, i) => ({
        key: `std_${i}`,
        label,
        unit: '',
        tooltip: peers.standard_tooltips?.[i] || label,
        isStandard: true
      }))

  return (
    <Card>
      <CardHeader
        title='Peer Benchmark'
        subheader={peers.sector_label || undefined}
        titleTypographyProps={{ variant: 'h6', color: 'primary' }}
        subheaderTypographyProps={{ variant: 'caption' }}
      />

      {primaryPeers.length > 0 ? (
        <TableContainer component={Paper} elevation={0} sx={{ overflowX: 'auto' }}>
          <Table size='small'>
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell
                  sx={{
                    position: 'sticky',
                    left: 0,
                    zIndex: 2,
                    bgcolor: 'background.default',
                    fontWeight: 700,
                    minWidth: 210,
                    borderRight: 1,
                    borderColor: 'divider'
                  }}
                >
                  Company
                </TableCell>

                {kpiCols.map((col, idx) => (
                  <TableCell key={`hdr-kpi-${col.key}-${idx}`} align='right' sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                    <Tooltip title={col.tooltip || col.label} arrow>
                      <Box component='span' sx={{ cursor: 'help' }}>
                        {col.label}
                        {col.unit ? (
                          <Typography variant='caption' color='text.secondary' display='block' sx={{ fontSize: '0.65rem', fontWeight: 400 }}>
                            {col.unit}
                          </Typography>
                        ) : null}
                      </Box>
                    </Tooltip>
                  </TableCell>
                ))}

                {standardHeaders.map((col, idx) => (
                  <TableCell key={`hdr-std-${col.key}-${idx}`} align='right' sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                    <Tooltip title={col.tooltip || col.label} arrow>
                      <Box component='span' sx={{ cursor: 'help' }}>
                        {col.label}
                        {col.unit ? (
                          <Typography variant='caption' color='text.secondary' display='block' sx={{ fontSize: '0.65rem', fontWeight: 400 }}>
                            {col.unit}
                          </Typography>
                        ) : null}
                      </Box>
                    </Tooltip>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {primaryPeers.map((peer, idx) => (
                <PrimaryPeerItem
                  key={`primary-${peer.name}-${idx}`}
                  peer={peer}
                  kpiCols={kpiCols}
                  stdCols={standardHeaders}
                  highlighted={isCurrentCompany(peer.name, currentSymbol)}
                />
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : null}

      {otherPeers.length > 0 ? (
        <>
          <Divider />
          <Box sx={{ px: 4, py: 2 }}>
            <Typography variant='subtitle2' sx={{ fontWeight: 700 }}>
              Other Similar Companies
            </Typography>
          </Box>
          <TableContainer component={Paper} elevation={0} sx={{ overflowX: 'auto' }}>
            <Table size='small'>
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell
                    sx={{
                      position: 'sticky',
                      left: 0,
                      zIndex: 2,
                      bgcolor: 'background.default',
                      fontWeight: 700,
                      minWidth: 210,
                      borderRight: 1,
                      borderColor: 'divider'
                    }}
                  >
                    Company
                  </TableCell>
                  {standardHeaders.map((col, idx) => (
                    <TableCell key={`other-hdr-${col.key}-${idx}`} align='right' sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                      <Tooltip title={col.tooltip || col.label} arrow>
                        <Box component='span' sx={{ cursor: 'help' }}>
                          {col.label}
                          {col.unit ? (
                            <Typography variant='caption' color='text.secondary' display='block' sx={{ fontSize: '0.65rem', fontWeight: 400 }}>
                              {col.unit}
                            </Typography>
                          ) : null}
                        </Box>
                      </Tooltip>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {otherPeers.map((peer, idx) => {
                  const highlighted = isCurrentCompany(peer.name, currentSymbol)

                  return (
                    <TableRow key={`other-${peer.name}-${idx}`} hover sx={{ bgcolor: highlighted ? 'action.hover' : undefined }}>
                      <TableCell
                        sx={{
                          position: 'sticky',
                          left: 0,
                          zIndex: 1,
                          bgcolor: highlighted ? 'action.hover' : 'background.paper',
                          fontWeight: 600,
                          borderRight: 1,
                          borderColor: 'divider',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {peer.name}
                      </TableCell>
                      {standardHeaders.map((col, cIdx) => {
                        const val = peer.standard?.[col.label] ?? peer.standard_values?.[cIdx] ?? null
                        const isGrowth = /var|roce|div/i.test(col.label)

                        return (
                          <TableCell key={`other-${peer.name}-${col.key}-${cIdx}`} align='right' sx={{ whiteSpace: 'nowrap' }}>
                            {isGrowth ? (
                              <GrowthValueCell value={val} />
                            ) : (
                              <Typography variant='body2'>{formatCellText(val)}</Typography>
                            )}
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      ) : null}
    </Card>
  )
}

export default PeersComparisonCard
