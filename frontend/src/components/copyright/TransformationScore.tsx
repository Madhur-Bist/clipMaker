import { Copyright } from '../../types';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';

interface TransformationScoreProps {
  copyright: Copyright;
}

export function TransformationScore({ copyright }: TransformationScoreProps) {
  const getOriginalityBadge = () => {
    const label = copyright.analysisDetails?.originalityLabel;
    switch (label) {
      case 'low': return <Badge variant="error">Low</Badge>;
      case 'medium': return <Badge variant="warning">Medium</Badge>;
      case 'high': return <Badge variant="success">High</Badge>;
      default: return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <div className="glass p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Transformation Analysis</h3>
      <div className="space-y-4">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>Transformation Score</span>
            <span className="font-bold">{copyright.transformationScore}%</span>
          </div>
          <Progress value={copyright.transformationScore} />
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span>Originality Score</span>
            <span className="font-bold">{copyright.originalityScore}%</span>
          </div>
          <Progress value={copyright.originalityScore} />
          <div className="mt-1">{getOriginalityBadge()}</div>
        </div>
        <p className="text-xs text-gray-500">
          Higher transformation + lower originality = better fair use position
        </p>
      </div>
    </div>
  );
}
