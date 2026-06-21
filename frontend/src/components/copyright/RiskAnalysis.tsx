import { Copyright } from '../../types';
import { Badge } from '../ui/badge';
import { getRiskColor } from '../../lib/utils';

interface RiskAnalysisProps {
  copyright: Copyright;
}

export function RiskAnalysis({ copyright }: RiskAnalysisProps) {
  return (
    <div className="glass p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Copyright Risk Analysis</h3>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm">Source Classification</span>
          <Badge variant="outline" className="capitalize">{copyright.sourceClassification}</Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">Risk Level</span>
          <Badge className={getRiskColor(copyright.riskScore)}>
            {copyright.riskScore.toUpperCase()}
          </Badge>
        </div>
        <p className="text-sm text-gray-400">{copyright.riskReason}</p>
      </div>
    </div>
  );
}
