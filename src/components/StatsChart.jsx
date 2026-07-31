import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

function StatsChart({ proposals }) {
  // Compter par service
  const serviceCounts = proposals.reduce((acc, p) => {
    const service = p.service || 'Non défini';
    acc[service] = (acc[service] || 0) + 1;
    return acc;
  }, {});

  const serviceData = Object.entries(serviceCounts).map(([name, value]) => ({ name, value }));

  // Compter par mois (date)
  const monthCounts = proposals.reduce((acc, p) => {
    if (p.date) {
      const month = p.date.substring(0, 7); // YYYY-MM
      acc[month] = (acc[month] || 0) + 1;
    }
    return acc;
  }, {});

  const monthData = Object.entries(monthCounts)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return (
    <div className="stats-charts">
      <div className="chart-container">
        <h4>Propositions par service</h4>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={serviceData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
              {serviceData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-container">
        <h4>Évolution mensuelle</h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={monthData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#4a7cf7" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default StatsChart;