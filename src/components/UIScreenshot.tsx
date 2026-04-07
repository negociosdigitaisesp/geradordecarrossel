import React from 'react';

interface UIScreenshotProps {
  type: string;
  data: any;
}

export const UIScreenshot: React.FC<UIScreenshotProps> = ({ type, data }) => {
  if (type === 'meta-ads-manager') {
    return (
      <div className="bg-[#1C1E21] text-white p-4 rounded-lg font-sans text-xs">
        <div className="border-b border-gray-700 pb-2 mb-2 font-bold">Gerenciador de Anúncios</div>
        <table className="w-full text-left">
          <thead>
            <tr className="text-gray-400">
              <th>Campanha</th>
              <th>Alcance</th>
              <th>CTR</th>
              <th>Resultados</th>
            </tr>
          </thead>
          <tbody>
            {data.campaigns.map((c: any, i: number) => (
              <tr key={i}>
                <td>{c.name}</td>
                <td>{c.reach}</td>
                <td className={c.ctr > 2 ? 'text-blue-400' : 'text-red-400'}>{c.ctr}%</td>
                <td>{c.results}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  
  if (type === 'dashboard-revenue') {
    return (
      <div className="bg-[#111827] p-4 rounded-lg text-white font-sans">
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-[#1E3A5F] p-2 rounded">Receita: {data.revenue}</div>
          <div className="bg-[#1E3A5F] p-2 rounded">Clientes: {data.clients}</div>
          <div className="bg-[#1E3A5F] p-2 rounded">Conv: {data.conversion}</div>
        </div>
        <div className="flex items-end gap-1 h-16">
          {data.chartData.map((val: number, i: number) => (
            <div key={i} className="bg-[#1E90FF] w-full" style={{ height: `${val}%` }}></div>
          ))}
        </div>
      </div>
    );
  }

  // Add other types as needed...
  return <div className="p-4 bg-gray-800 text-white">Mockup: {type}</div>;
};
