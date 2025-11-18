import { StatCard } from '../StatCard';
import { FileText } from 'lucide-react';

export default function StatCardExample() {
  return (
    <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
      <StatCard
        title="Total Extractions"
        value={42}
        description="PDFs processed this month"
        icon={FileText}
        trend={{ value: "12% from last month", isPositive: true }}
      />
      <StatCard
        title="Success Rate"
        value="98.5%"
        description="Extraction accuracy"
        icon={FileText}
      />
      <StatCard
        title="Recent Activity"
        value={7}
        description="Extractions in last 24h"
        icon={FileText}
      />
    </div>
  );
}
