import { useMemo } from 'react';
import {
  ResponsiveLine,
  type LineSeries,
  type SliceTooltipProps,
} from '@nivo/line';
import { ResponsivePie, type PieTooltipProps } from '@nivo/pie';
import { ResponsiveBar, type BarTooltipProps } from '@nivo/bar';
import {
  Card,
  CardTitle,
  CardDescription,
  EmptyState,
  Badge,
  Skeleton,
} from '@/components/ui';
import { useAdminAnalytics, useTheme } from '@/hooks';
import { STATUS_LABELS, type TicketStatus } from '@/types';
import type { StatusCount, WorkloadItem } from '@/types';
import type { BadgeColor } from '@/components/ui';

interface ChartPalette {
  created: string;
  resolved: string;
  open: string;
  inProgress: string;
  closed: string;
  workload: string;
}

interface StatusDatum {
  id: string;
  label: string;
  value: number;
  color: string;
}

type WorkloadDatum = {
  label: string;
  count: number;
};

const STATUS_BADGE_COLORS: Record<TicketStatus, BadgeColor> = {
  OPEN: 'green',
  IN_PROGRESS: 'blue',
  CLOSED: 'zinc',
};

const statusOrder: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED'];

const chartTheme = {
  background: 'transparent',
  text: {
    fontSize: 12,
    fill: 'var(--ui-muted)',
    fontFamily: 'var(--font-sans)',
  },
  axis: {
    domain: {
      line: {
        stroke: 'var(--ui-border)',
        strokeWidth: 1,
      },
    },
    ticks: {
      line: {
        stroke: 'var(--ui-border)',
        strokeWidth: 1,
      },
      text: {
        fill: 'var(--ui-muted)',
      },
    },
    legend: {
      text: {
        fill: 'var(--ui-text)',
        fontSize: 12,
      },
    },
  },
  grid: {
    line: {
      stroke: 'var(--ui-border)',
      strokeWidth: 1,
      strokeDasharray: '4 6',
    },
  },
  legends: {
    text: {
      fill: 'var(--ui-muted)',
    },
  },
  tooltip: {
    container: {
      background: 'var(--ui-surface)',
      color: 'var(--ui-text)',
      fontSize: 12,
      borderRadius: 12,
      border: '1px solid var(--ui-border)',
      boxShadow: '0 12px 32px rgba(15, 19, 18, 0.18)',
    },
  },
};

const tooltipContainerClass =
  'rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-text)] shadow-lg';

const getStatusCount = (counts: StatusCount[], status: TicketStatus) => {
  const match = counts.find((item) => item.status === status);
  return match ? match.count : 0;
};

const formatPerson = (item: WorkloadItem) => {
  if (!item.assigneeId) {
    return 'Unassigned';
  }
  return item.fullName || item.email || item.assigneeId.slice(0, 8);
};

const AnalyticsSkeleton = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: 4 }, (_, index) => (
        <Card key={`metric-${index}`}>
          <Skeleton className="h-3 w-20" rounded="sm" />
          <Skeleton className="mt-4 h-8 w-24" />
        </Card>
      ))}
    </div>

    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <Card className="xl:col-span-2">
        <CardTitle>Ticket Volume (Last 14 Days)</CardTitle>
        <Skeleton className="mt-6 h-40 w-full" rounded="lg" />
      </Card>
      <Card>
        <CardTitle>Status Breakdown</CardTitle>
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={`status-${index}`} className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-24" rounded="sm" />
                <Skeleton className="h-5 w-10" rounded="full" />
              </div>
              <Skeleton className="h-2 w-full" rounded="full" />
            </div>
          ))}
        </div>
      </Card>
    </div>

    <Card>
      <CardTitle>Workload Distribution</CardTitle>
      <div className="mt-4 space-y-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={`workload-${index}`} className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-3 w-32" rounded="sm" />
              <Skeleton className="h-2 w-24" rounded="sm" />
            </div>
            <Skeleton className="h-5 w-16" rounded="full" />
          </div>
        ))}
      </div>
    </Card>
  </div>
);

const LineTooltip = ({ slice }: SliceTooltipProps<LineSeries>) => {
  const label = slice.points[0] ? String(slice.points[0].data.x) : 'Day';
  const displayLabel = label.length > 5 ? label.slice(5) : label;

  return (
    <div className={tooltipContainerClass}>
      <div className="text-[10px] uppercase tracking-wide text-[var(--ui-muted)]">
        {displayLabel}
      </div>
      <div className="mt-2 space-y-1">
        {slice.points.map((point) => (
          <div key={point.id} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: point.seriesColor }}
              />
              <span className="text-[var(--ui-text)]">
                {String(point.seriesId)}
              </span>
            </div>
            <span className="text-[var(--ui-muted)]">{String(point.data.y)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const PieTooltip = ({ datum }: PieTooltipProps<StatusDatum>) => (
  <div className={tooltipContainerClass}>
    <div className="flex items-center gap-2">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: datum.color }}
      />
      <span className="text-[var(--ui-text)]">{datum.label}</span>
      <span className="ml-auto text-[var(--ui-muted)]">{datum.value}</span>
    </div>
  </div>
);

const BarTooltip = ({ indexValue, value, color }: BarTooltipProps<WorkloadDatum>) => (
  <div className={tooltipContainerClass}>
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      <span className="text-[var(--ui-text)]">{String(indexValue)}</span>
      <span className="ml-auto text-[var(--ui-muted)]">{value}</span>
    </div>
  </div>
);

export const AdminAnalyticsPage = () => {
  const { data, isLoading, error } = useAdminAnalytics(30);
  const { theme } = useTheme();

  const palette = useMemo<ChartPalette>(() => {
    if (theme === 'dark') {
      return {
        created: '#2dd4bf',
        resolved: '#fbbf24',
        open: '#34d399',
        inProgress: '#60a5fa',
        closed: '#94a3b8',
        workload: '#2dd4bf',
      };
    }

    return {
      created: '#0f766e',
      resolved: '#f59e0b',
      open: '#10b981',
      inProgress: '#3b82f6',
      closed: '#94a3b8',
      workload: '#0f766e',
    };
  }, [theme]);

  const recentVolume = useMemo(() => (data ? data.volume.slice(-14) : []), [data]);
  const volumeSeries = useMemo<LineSeries[]>(
    () => {
      if (recentVolume.length === 0) {
        return [];
      }

      return [
        {
          id: 'Created',
          data: recentVolume.map((point) => ({
            x: point.day,
            y: point.createdCount,
          })),
        },
        {
          id: 'Resolved',
          data: recentVolume.map((point) => ({
            x: point.day,
            y: point.resolvedCount,
          })),
        },
      ];
    },
    [recentVolume]
  );

  const statusColors = useMemo<Record<TicketStatus, string>>(
    () => ({
      OPEN: palette.open,
      IN_PROGRESS: palette.inProgress,
      CLOSED: palette.closed,
    }),
    [palette]
  );

  const statusData = useMemo<StatusDatum[]>(() => {
    if (!data) {
      return statusOrder.map((status) => ({
        id: status,
        label: STATUS_LABELS[status],
        value: 0,
        color: statusColors[status],
      }));
    }

    return statusOrder.map((status) => ({
      id: status,
      label: STATUS_LABELS[status],
      value: getStatusCount(data.statusCounts, status),
      color: statusColors[status],
    }));
  }, [data, statusColors]);

  const statusTotal = statusData.reduce((total, item) => total + item.value, 0);

  const workloadData = useMemo<WorkloadDatum[]>(() => {
    if (!data) {
      return [];
    }

    return data.workload
      .map((item) => ({
        label: formatPerson(item),
        count: item.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [data]);

  const workloadKeys = ['count'];

  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Analytics unavailable"
        description="We couldn't load analytics right now. Please try again."
      />
    );
  }

  const openCount = getStatusCount(data.statusCounts, 'OPEN');
  const inProgressCount = getStatusCount(data.statusCounts, 'IN_PROGRESS');
  const closedCount = getStatusCount(data.statusCounts, 'CLOSED');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <p className="text-sm text-[var(--ui-muted)]">Open</p>
          <p className="mt-2 text-3xl font-bold text-[var(--ui-text)]">{openCount}</p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--ui-muted)]">In Progress</p>
          <p className="mt-2 text-3xl font-bold text-[var(--ui-text)]">{inProgressCount}</p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--ui-muted)]">Closed</p>
          <p className="mt-2 text-3xl font-bold text-[var(--ui-text)]">{closedCount}</p>
        </Card>
        <Card>
          <p className="text-sm text-[var(--ui-muted)]">MTTR (hours)</p>
          <p className="mt-2 text-3xl font-bold text-[var(--ui-text)]">
            {data.mttrHours.toFixed(1)}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Ticket Volume</CardTitle>
              <CardDescription>Created vs resolved, last 14 days.</CardDescription>
            </div>
            <Badge color="zinc" size="sm">
              Rolling 14 days
            </Badge>
          </div>

          {recentVolume.length === 0 ? (
            <p className="text-sm text-[var(--ui-muted)] mt-4">No ticket activity yet.</p>
          ) : (
            <div className="mt-6 h-60">
              <ResponsiveLine
                data={volumeSeries}
                margin={{ top: 10, right: 24, bottom: 48, left: 48 }}
                xScale={{ type: 'point' }}
                yScale={{ type: 'linear', min: 0, max: 'auto', stacked: false }}
                curve="monotoneX"
                colors={[palette.created, palette.resolved]}
                lineWidth={3}
                enableArea
                areaOpacity={0.12}
                pointSize={8}
                pointColor="var(--ui-surface)"
                pointBorderWidth={2}
                pointBorderColor={{ from: 'series.color' }}
                enableSlices="x"
                sliceTooltip={LineTooltip}
                useMesh
                enableGridX={false}
                axisBottom={{
                  tickRotation: -30,
                  format: (value) => String(value).slice(5),
                }}
                axisLeft={{ tickValues: 5 }}
                theme={chartTheme}
              />
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--ui-muted)]">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: palette.created }}
              />
              <span>Created</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: palette.resolved }}
              />
              <span>Resolved</span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle>Status Breakdown</CardTitle>
              <CardDescription>{statusTotal} tracked tickets.</CardDescription>
            </div>
          </div>

          {statusTotal === 0 ? (
            <p className="text-sm text-[var(--ui-muted)] mt-4">No ticket status data yet.</p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-[160px_1fr] sm:items-center">
              <div className="relative h-40">
                <ResponsivePie
                  data={statusData}
                  margin={{ top: 10, right: 10, bottom: 10, left: 10 }}
                  innerRadius={0.6}
                  padAngle={1.5}
                  cornerRadius={4}
                  activeOuterRadiusOffset={6}
                  colors={{ datum: 'data.color' }}
                  enableArcLabels={false}
                  enableArcLinkLabels={false}
                  tooltip={PieTooltip}
                  theme={chartTheme}
                />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] uppercase tracking-wide text-[var(--ui-muted)]">
                    Total
                  </span>
                  <span className="text-xl font-semibold text-[var(--ui-text)]">
                    {statusTotal}
                  </span>
                </div>
              </div>
              <div className="space-y-3">
                {statusOrder.map((status) => {
                  const count = getStatusCount(data.statusCounts, status);
                  return (
                    <div key={status} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: statusColors[status] }}
                        />
                        <span className="text-[var(--ui-text)]">
                          {STATUS_LABELS[status]}
                        </span>
                      </div>
                      <Badge color={STATUS_BADGE_COLORS[status]} size="sm">
                        {count}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Workload Distribution</CardTitle>
            <CardDescription>Top assignees by active ticket count.</CardDescription>
          </div>
          {workloadData.length > 0 && (
            <Badge color="zinc" size="sm">
              Top {Math.min(workloadData.length, 8)}
            </Badge>
          )}
        </div>

        {workloadData.length === 0 ? (
          <p className="text-sm text-[var(--ui-muted)] mt-4">No active tickets yet.</p>
        ) : (
          <div className="mt-6 h-72">
            <ResponsiveBar
              data={workloadData}
              keys={workloadKeys}
              indexBy="label"
              margin={{ top: 10, right: 20, bottom: 40, left: 140 }}
              padding={0.35}
              colors={[palette.workload]}
              layout="horizontal"
              enableGridY={false}
              enableLabel={false}
              axisTop={null}
              axisRight={null}
              axisBottom={{
                tickSize: 0,
                tickPadding: 8,
                tickRotation: 0,
                legend: 'Active tickets',
                legendOffset: 32,
                legendPosition: 'middle',
              }}
              axisLeft={{
                tickSize: 0,
                tickPadding: 12,
                tickRotation: 0,
              }}
              borderRadius={6}
              tooltip={BarTooltip}
              theme={chartTheme}
            />
          </div>
        )}
      </Card>
    </div>
  );
};
