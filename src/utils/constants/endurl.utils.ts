// Endurl constants

export const ENDURL = {
  // server status
  GET_SERVER_STATUS: 'ticker/admin/server-status',
  POST_SMART_LOGIN: 'ticker/admin/smart-login',

  // Raw Stock
  GET_RAW_STOCKS: 'ticker/admin/raw-stocks',
  GET_RAW_STOCKS_SUMMARY: 'ticker/admin/raw-stocks/summary',
  GET_RAW_STOCK_BY_ID: 'ticker/admin/raw-stock/:id',
  POST_RAW_STOCK: 'ticker/admin/raw-stock',
  GET_STOCK_UNIVERSE_AUDIT: 'ticker/admin/stock-universe-audit',
  MARK_STOCK_UNIVERSE_INACTIVE: 'ticker/admin/stock-universe-audit/mark-inactive',
  MARK_STOCK_UNIVERSE_ROW_INACTIVE: 'ticker/admin/stock-universe-audit/mark-row-inactive',
  ADD_STOCK_FROM_AUDIT: 'ticker/admin/stock-universe-audit/add-stock',
  ADD_STOCKS_FROM_AUDIT: 'ticker/admin/stock-universe-audit/add-stocks',
  POST_RAW_STOCK_STATUS: 'ticker/master/create',
  POST_RAW_STOCK_PRICE: 'ticker/admin/raw-stock-price',

  // Stock Endpoints
  GET_ALL_ACTIVE_STOCKS: 'ticker/activestock',
  POST_ACTIVE_STOCK_WATCHLIST_SNAPSHOT: 'ticker/activestock/watchlist-snapshot',
  POST_ACTIVE_STOCK_BACKTEST_ANALYTICS: 'ticker/activestock/backtest-analytics',
  GET_STOCK_BY_SYMBOL: 'ticker/stocks/symbol/:symbol',
  GET_STOCK_BY_ID: 'ticker/stocks/:id',

  // Historical Universe / Backtesting Phase 1
  GET_HISTORICAL_UNIVERSE_RULES: 'ticker/historical-universe/rules',
  POST_HISTORICAL_UNIVERSE_FILTER_CACHE: 'ticker/historical-universe/filter/cache',
  POST_HISTORICAL_UNIVERSE_FILTER: 'ticker/historical-universe/filter',

  // Stock Fundamental
  Fetch_STOCK_FUNDAMENTAL: 'ticker/fundamentals/fetch',
  GET_STOCK_FUNDAMENTAL_DETAILS: 'ticker/fundamentals',
  GET_STOCK_FUNDAMENTAL_OVERVIEW_DETAILS: 'ticker/fundamentals/overview',
  GET_STOCK_FUNDAMENTAL_QUARTERLY_DETAILS: 'ticker/fundamentals/quarterly',
  GET_STOCK_FUNDAMENTAL_PROFIT_LOSS_DETAILS: 'ticker/fundamentals/profit-loss',
  GET_STOCK_FUNDAMENTAL_BALANCE_SHEET_DETAILS: 'ticker/fundamentals/balance-sheet',
  GET_STOCK_FUNDAMENTAL_CASH_FLOW_DETAILS: 'ticker/fundamentals/cash-flow',
  GET_STOCK_FUNDAMENTAL_RATIOS_DETAILS: 'ticker/fundamentals/ratios',
  GET_STOCK_FUNDAMENTAL_SHAREHOLDING_DETAILS: 'ticker/fundamentals/shareholding',
  GET_STOCK_DIVIDEND_ANALYSIS: 'ticker/fundamentals/analysis/dividend',
  GET_STOCK_DIVIDEND_ANALYSIS_BY_SYMBOL: 'ticker/fundamentals/analysis/dividend/:symbol',
  GET_STOCK_GROWTH_ANALYSIS: 'ticker/fundamentals/analysis/growth',
  GET_STOCK_GROWTH_ANALYSIS_BY_SYMBOL: 'ticker/fundamentals/analysis/growth/:symbol',
  GET_STOCK_GARP_ANALYSIS: 'ticker/fundamentals/analysis/garp',
  GET_STOCK_GARP_ANALYSIS_BY_SYMBOL: 'ticker/fundamentals/analysis/garp/:symbol',
  GET_STOCK_VALUE_ANALYSIS: 'ticker/fundamentals/analysis/value',
  GET_STOCK_VALUE_ANALYSIS_BY_SYMBOL: 'ticker/fundamentals/analysis/value/:symbol',
  GET_STOCK_PIVOT_ANALYSIS: 'ticker/fundamentals/analysis/pivot',
  GET_STOCK_PIVOT_ANALYSIS_BY_SYMBOL: 'ticker/fundamentals/analysis/pivot/:symbol',
  FUNDAMENTAL_SCHEMA_AUDIT: 'ticker/fundamentals/schema-audit',
  FUNDAMENTAL_SCHEMA_AUDIT_FINALIZE: 'ticker/fundamentals/schema-audit/finalize',

  // IPO GMP
  FETCH_IPO_GMP: 'ticker/ipo-gmp',

  // EOD
  FETCH_EOD_BY_RANGE_CHUNKED: 'ticker/eod/fetch-by-range-chunked',
  GET_EOD_MASTER_RANGE: 'ticker/eod/master',

  // Market Indices
  GET_INDICES: 'ticker/indices',
  GET_INDEX_EOD: 'ticker/indices/:symbol/eod',
  POST_SYNC_INDEX_EOD: 'ticker/indices/sync-eod',

  // Master Stock
  GET_MASTER_STOCKS: 'ticker/master',
  UPDATE_MASTER_TOKEN_EXCHANGE: 'ticker/master/:id/token-exchange',
  MARK_MASTER_STOCK_INACTIVE: 'ticker/master/:id/inactive',

  // authentication
  REGISTER: 'user/auth/register',
  LOGIN: 'user/auth/login',
  VERIFY_EMAIL: 'user/auth/verify-email',
  RESEND_OTP: 'user/auth/resend-verification-otp',
  FORGOT_PASSWORD: 'user/auth/forgot-password',
  RESET_PASSWORD: 'user/auth/reset-password',

  // Portfolio
  GET_PORTFOLIO_TYPES: 'user/portfolio-types',
  GET_MY_PORTFOLIOS: 'user/my-portfolios',
  CREATE_PORTFOLIO: 'user/my-portfolios',
  GET_MY_PORTFOLIO_BY_ID: 'user/my-portfolios/:id',
  CREATE_ORDER: 'user/order/place',
  GET_STOCK_HOLDINGS: 'user/my-portfolios/holdings',
  GET_PORTFOLIO_DETAILS: 'user/my-portfolios/:portfolioId/holdings',
  UPDATE_BACKTEST_PORTFOLIO_META: 'user/my-portfolios/:portfolioId/backtest-meta',
  GET_PORTFOLIO_HOLDING_ORDERS: 'user/my-portfolios/:portfolioId/holdings/:activeStockId/orders',
  GET_OPEN_ORDERS: 'user/order/open/:portfolioId',
  GET_OVERVIEW: 'user/dashboard',
  GET_DASHBOARD: 'user/dashboard',
  LOAD_WALLET_FUND: 'user/wallet/load',
  TRANSFER_WALLET_TO_PORTFOLIO: 'user/wallet/transfer-to-portfolio/:portfolioId',

  // Tax Planner
  USER_TAX_PLANNER_LIST: 'user/tax-planner',
  USER_TAX_PLANNER_ACTIVE: 'user/tax-planner/active',
  USER_TAX_PLANNER_ITEM: 'user/tax-planner/:planId',

  // BSE Corporate Announcements (Stock News)
  NEWS_BSE_FETCH: 'content/news-content/bse/fetch',
  NEWS_BSE_LIST: 'content/news-content/bse/list',
  NEWS_BSE_CATEGORIES: 'content/news-content/bse/categories',
  NEWS_BSE_ITEM: 'content/news-content/bse/news/:id',
  NEWS_NEW_APPROACH_SUMMARIZE: 'content/news-content/new-approach/summarize-by-news-id',
  NEWS_NEW_APPROACH_IMPORTANT: 'content/news-content/new-approach/important-points',

  // Stock Search & EOD Tools
  GET_STOCK_SEARCH_ANALYSIS: 'ticker/fundamentals/analysis/search',
  GET_STOCK_SEARCH_SUGGESTIONS: 'ticker/fundamentals/analysis/search/suggestions',
  POST_HISTORICAL_UNIVERSE_SEARCH: 'ticker/historical-universe/search',
  POST_HISTORICAL_UNIVERSE_SEARCH_SPLIT: 'ticker/historical-universe/search-split',
  POST_HISTORICAL_UNIVERSE_SEARCH_SPLIT_FAST: 'ticker/historical-universe/search-split-fast',
  POST_EOD_SYNC_DAILY_FULL_TRIGGER: 'ticker/eod/sync-daily-full-trigger',
  GET_STOCK_SHORTS_TOPICS: 'ticker/stock-shorts/topics'
}
