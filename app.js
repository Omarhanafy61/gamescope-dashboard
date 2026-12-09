// Dashboard configuration
const filterKeys = ['year', 'platform', 'genre'];
const colors = ['#9b82ff', '#49b9ff', '#e879f9', '#34d399', '#fbbf24'];
const charts = {};
let currentRecords = [];

function totalSales(records) {
  return records.reduce((sum, record) => sum + record.sales, 0);
}

function groupSales(records, key) {
  const categories = [...new Set(records.map(record => record[key]))].sort();
  return Object.fromEntries(categories.map(category => [
    category,
    totalSales(records.filter(record => record[key] === category))
  ]));
}

function topCategory(groups) {
  return Object.entries(groups).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
}

// Build the filter dropdowns.
function initializeFilters() {
  for (const key of filterKeys) {
    const values = [...new Set(gameData.map(record => record[key]))].sort();
    const label = document.createElement('label');
    label.textContent = key[0].toUpperCase() + key.slice(1);
    const select = document.createElement('select');
    select.id = key;
    select.add(new Option('All', ''));
    values.forEach(value => select.add(new Option(value, value)));
    select.addEventListener('change', updateDashboard);
    label.append(select);
    document.getElementById('filters').append(label);
  }
}

// Render each chart independently.
function drawChart(id, type, groups) {
  const canvas = document.getElementById(id);
  if (!window.Chart) {
    if (!canvas.nextElementSibling) {
      canvas.insertAdjacentHTML('afterend', '<small>Chart library unavailable.</small>');
    }
    return;
  }
  try {
    charts[id]?.destroy();
    charts[id] = new Chart(canvas, {
      type,
      data: {
        labels: Object.keys(groups),
        datasets: [{
          label: 'Sales (M)',
          data: Object.values(groups),
          backgroundColor: colors,
          borderColor: '#9b82ff',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: type === 'doughnut', labels: { color: '#eef0ff' } }
        },
        scales: type === 'doughnut' ? {} : {
          x: { ticks: { color: '#b8b9da' } },
          y: {
            beginAtZero: true,
            ticks: { color: '#b8b9da' },
            title: { display: true, text: 'Sales (M)', color: '#eef0ff' }
          }
        }
      }
    });
  } catch (error) {
    console.error('Chart rendering failed:', id, error);
  }
}

// Recalculate the KPIs, table and charts after every filter change.
function updateDashboard() {
  currentRecords = gameData.filter(record => filterKeys.every(key => {
    const selected = document.getElementById(key).value;
    return !selected || String(record[key]) === selected;
  }));
  const records = currentRecords;
  const platforms = groupSales(records, 'platform');
  const genres = groupSales(records, 'genre');
  const years = groupSales(records, 'year');
  const average = records.length
    ? (records.reduce((sum, record) => sum + record.rating, 0) / records.length).toFixed(2)
    : '—';

  const metrics = [
    ['Total sales', totalSales(records).toFixed(2) + 'M'],
    ['Average rating', average],
    ['Top genre', topCategory(genres)],
    ['Top platform', topCategory(platforms)]
  ];
  document.getElementById('kpis').innerHTML = metrics.map(([label, value]) =>
    '<article><small>' + label + '</small><strong>' + value + '</strong></article>'
  ).join('');
  document.getElementById('count').textContent = records.length + ' records';
  document.getElementById('records').innerHTML = records.map(record =>
    '<tr>' + Object.values(record).map(value => '<td>' + value + '</td>').join('') + '</tr>'
  ).join('');

  drawChart('bar', 'bar', platforms);
  drawChart('line', 'line', years);
  drawChart('pie', 'doughnut', genres);
}

// Export the current filtered records as CSV.
function exportCSV() {
  const csv = [
    Object.keys(gameData[0]).join(','),
    ...currentRecords.map(record => Object.values(record).join(','))
  ].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'games_filtered.csv';
  link.click();
  URL.revokeObjectURL(url);
}

initializeFilters();
document.getElementById('export').addEventListener('click', exportCSV);
updateDashboard();
