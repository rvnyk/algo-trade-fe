/*
 * Stock Analysis Dashboard
 *
 * This file defines a small React application that communicates with a
 * backend API to retrieve stock price information within a specified
 * date range.  Once the data is fetched the application uses Plotly
 * to display four types of charts: a candlestick chart, a MACD
 * oscillator, an RSI chart, and a predicted versus actual price plot.
 *
 * The API is assumed to accept three query parameters—symbol, start
 * and end—and returns a JSON object containing the data needed for
 * each chart.  See the README or your backend documentation for the
 * exact response schema expected by this frontend.  If you need to
 * change the API endpoint or query parameter names, adjust the
 * `API_ENDPOINT` constant accordingly.
 */
(function () {
  const { useState, useEffect } = React;

  /**
   * Base endpoint for retrieving stock data.  The backend should expose
   * a route that accepts a symbol, start date and end date and returns
   * a JSON payload containing candlestick, MACD, RSI and prediction
   * data.  The URL below assumes the frontend and backend are served
   * from the same host; update it if your API lives elsewhere.
   */
  const API_ENDPOINT = '/api/stock-data';

  /**
   * Main application component.  Renders a simple form for inputting a
   * stock symbol and date range.  After fetching data from the API
   * the component delegates chart rendering to Plotly (see
   * renderCharts).
   */
  function App() {
    const [symbol, setSymbol] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    /**
     * Fetch data from the backend API.  If any field is missing the
     * function sets an error state and aborts.  Otherwise it builds
     * the query string and uses the Fetch API to retrieve JSON data.
     */
    async function fetchData() {
      if (!symbol || !startDate || !endDate) {
        setError('Please fill in all fields.');
        return;
      }
      setLoading(true);
      setError(null);
      setData(null);
      const url = `${API_ENDPOINT}?symbol=${encodeURIComponent(symbol)}&start=${startDate}&end=${endDate}`;
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}`);
        }
        const json = await response.json();
        setData(json);
      } catch (err) {
        setError(err.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    }

    /**
     * Whenever new data is loaded render the charts.  Plotly handles
     * the charting logic; see renderCharts for details.
     */
    useEffect(() => {
      if (data) {
        renderCharts(data);
      }
    }, [data]);

    // Build the form and chart containers.  Once data is present a
    // Charts component is rendered which adds the divs used by Plotly.
    return React.createElement(
      'div',
      { className: 'container' },
      React.createElement('h1', null, 'Stock Analysis Dashboard'),
      React.createElement(
        'div',
        { className: 'form-group' },
        React.createElement('label', null, 'Stock Symbol'),
        React.createElement('input', {
          type: 'text',
          value: symbol,
          onChange: (e) => setSymbol(e.target.value),
          placeholder: 'e.g., AAPL',
        })
      ),
      React.createElement(
        'div',
        { className: 'form-group' },
        React.createElement('label', null, 'Start Date'),
        React.createElement('input', {
          type: 'date',
          value: startDate,
          onChange: (e) => setStartDate(e.target.value),
        })
      ),
      React.createElement(
        'div',
        { className: 'form-group' },
        React.createElement('label', null, 'End Date'),
        React.createElement('input', {
          type: 'date',
          value: endDate,
          onChange: (e) => setEndDate(e.target.value),
        })
      ),
      React.createElement(
        'button',
        {
          onClick: fetchData,
          disabled: loading,
        },
        loading ? 'Fetching…' : 'Fetch Data'
      ),
      error && React.createElement('div', { className: 'error' }, error),
      data && React.createElement(Charts, { data })
    );
  }

  /**
   * Simple component that renders containers for each chart.  The
   * actual charting is performed by Plotly in renderCharts.  Each
   * container is assigned a unique ID which Plotly targets.
   */
  function Charts({ data }) {
    return React.createElement(
      'div',
      { className: 'chart-container' },
      React.createElement('h2', null, 'Candlestick'),
      React.createElement('div', {
        id: 'candlestick-chart',
        style: { width: '100%', height: '400px' },
      }),
      React.createElement('h2', null, 'MACD'),
      React.createElement('div', {
        id: 'macd-chart',
        style: { width: '100%', height: '400px' },
      }),
      React.createElement('h2', null, 'RSI'),
      React.createElement('div', {
        id: 'rsi-chart',
        style: { width: '100%', height: '400px' },
      }),
      React.createElement('h2', null, 'Predicted vs. Actual'),
      React.createElement('div', {
        id: 'prediction-chart',
        style: { width: '100%', height: '400px' },
      })
    );
  }

  /**
   * Render all charts using Plotly.  This helper reads the JSON
   * structure returned by the backend and builds an array of traces
   * appropriate for each plot.  It gracefully handles missing fields
   * and merges a variety of potential property names to support
   * different backend schemas (e.g. 'dates' vs 'timestamps').
   *
   * @param {object} data Response from the backend.
   */
  function renderCharts(data) {
    if (typeof window.Plotly === 'undefined') {
      console.error('Plotly library is not loaded.');
      return;
    }

    // Candlestick chart
    if (data.candlestick) {
      const candlestick = data.candlestick;
      const x = candlestick.dates || candlestick.timestamps || [];
      const trace = {
        x: x,
        open: candlestick.open || [],
        high: candlestick.high || [],
        low: candlestick.low || [],
        close: candlestick.close || [],
        type: 'candlestick',
        name: 'OHLC',
        increasing: { line: { color: '#00B26F' } },
        decreasing: { line: { color: '#F44336' } },
      };
      const layout = {
        title: 'Candlestick',
        xaxis: { title: 'Date', type: 'category', rangeslider: { visible: false } },
        yaxis: { title: 'Price' },
        margin: { t: 40, b: 40 },
      };
      Plotly.newPlot('candlestick-chart', [trace], layout, { responsive: true });
    }

    // MACD chart
    if (data.macd) {
      const macd = data.macd;
      const x = macd.dates || macd.timestamps || [];
      const macdTrace = {
        x: x,
        y: macd.macd || [],
        type: 'scatter',
        mode: 'lines',
        name: 'MACD',
        line: { color: '#007bff' },
      };
      const signalTrace = {
        x: x,
        y: macd.signal || [],
        type: 'scatter',
        mode: 'lines',
        name: 'Signal',
        line: { color: '#00B26F' },
      };
      const histogramTrace = {
        x: x,
        y: macd.histogram || [],
        type: 'bar',
        name: 'Histogram',
        marker: { color: '#F44336' },
        opacity: 0.5,
        yaxis: 'y2',
      };
      const layout = {
        title: 'MACD',
        xaxis: { title: 'Date', type: 'category' },
        yaxis: { title: 'MACD' },
        yaxis2: {
          title: 'Histogram',
          overlaying: 'y',
          side: 'right',
          showgrid: false,
        },
        margin: { t: 40, b: 40 },
        legend: { orientation: 'h', y: -0.2 },
      };
      Plotly.newPlot('macd-chart', [macdTrace, signalTrace, histogramTrace], layout, { responsive: true });
    }

    // RSI chart
    if (data.rsi) {
      const rsi = data.rsi;
      const x = rsi.dates || rsi.timestamps || [];
      const values = rsi.values || rsi.rsi || [];
      const rsiTrace = {
        x: x,
        y: values,
        type: 'scatter',
        mode: 'lines',
        name: 'RSI',
        line: { color: '#FF9800' },
      };
      const upperLine = {
        x: x,
        y: Array(x.length).fill(70),
        type: 'scatter',
        mode: 'lines',
        name: 'Overbought (70)',
        line: { color: '#9E9E9E', dash: 'dash' },
      };
      const lowerLine = {
        x: x,
        y: Array(x.length).fill(30),
        type: 'scatter',
        mode: 'lines',
        name: 'Oversold (30)',
        line: { color: '#9E9E9E', dash: 'dash' },
      };
      const layout = {
        title: 'RSI',
        xaxis: { title: 'Date', type: 'category' },
        yaxis: { title: 'RSI' },
        margin: { t: 40, b: 40 },
        legend: { orientation: 'h', y: -0.2 },
      };
      Plotly.newPlot('rsi-chart', [rsiTrace, upperLine, lowerLine], layout, { responsive: true });
    }

    // Prediction chart
    if (data.prediction) {
      const pred = data.prediction;
      const x = pred.dates || pred.timestamps || [];
      const predicted = pred.predicted || pred.predict || pred.prediction || [];
      const actual = pred.actual || pred.actuals || pred.observed || null;
      const predictedTrace = {
        x: x,
        y: predicted,
        type: 'scatter',
        mode: 'lines',
        name: 'Predicted',
        line: { color: '#673AB7' },
      };
      const traces = [predictedTrace];
      if (Array.isArray(actual)) {
        traces.push({
          x: x,
          y: actual,
          type: 'scatter',
          mode: 'lines',
          name: 'Actual',
          line: { color: '#009688' },
        });
      }
      const layout = {
        title: 'Predicted vs. Actual',
        xaxis: { title: 'Date', type: 'category' },
        yaxis: { title: 'Price' },
        margin: { t: 40, b: 40 },
        legend: { orientation: 'h', y: -0.2 },
      };
      Plotly.newPlot('prediction-chart', traces, layout, { responsive: true });
    }
  }

  // Mount the React application into the DOM.
  ReactDOM.render(React.createElement(App), document.getElementById('root'));
})();