'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface TimeProgressCardsProps {
    dailyWorkedMinutes: number;
    weeklyWorkedMinutes: number;
    dailyTargetMinutes: number;
    weeklyTargetMinutes: number;
}

export function TimeProgressCards({
    dailyWorkedMinutes,
    weeklyWorkedMinutes,
    dailyTargetMinutes,
    weeklyTargetMinutes
}: TimeProgressCardsProps) {

    const formatTime = (totalMinutes: number) => {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = Math.floor(totalMinutes % 60);
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    };

    const dailyPercentage = dailyTargetMinutes > 0 ? (dailyWorkedMinutes / dailyTargetMinutes) * 100 : 0;
    const weeklyPercentage = weeklyTargetMinutes > 0 ? (weeklyWorkedMinutes / weeklyTargetMinutes) * 100 : 0;

    // Cap percentages at 100 for the bar, but maybe show higher text if needed?
    const dailyProgress = Math.min(100, dailyPercentage);
    const weeklyProgress = Math.min(100, weeklyPercentage);

    const remainingDaily = Math.max(0, dailyTargetMinutes - dailyWorkedMinutes);
    const remainingWeekly = Math.max(0, weeklyTargetMinutes - weeklyWorkedMinutes);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-4xl mx-auto">
            {/* Daily Card */}
            <Card>
                <CardContent className="pt-6">
                    <div className="text-center mb-4">
                        <h3 className="text-lg font-semibold text-muted-foreground mb-1">Día</h3>
                        <div className="text-4xl font-bold">{formatTime(dailyWorkedMinutes)}</div>
                        <p className="text-sm text-muted-foreground mt-1">Horas</p>
                    </div>

                    <div className="space-y-2">
                        <div className="relative h-8 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                                className="h-full bg-primary transition-all duration-500 ease-in-out"
                                style={{ width: `${dailyProgress}%` }}
                            />
                            <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center text-sm font-bold text-white mix-blend-difference">
                                {dailyPercentage.toFixed(2)}% - {formatTime(remainingDaily)} restantes
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Weekly Card */}
            <Card>
                <CardContent className="pt-6">
                    <div className="text-center mb-4">
                        <h3 className="text-lg font-semibold text-muted-foreground mb-1">Semana</h3>
                        <div className="text-4xl font-bold">{formatTime(weeklyWorkedMinutes)}</div>
                        <p className="text-sm text-muted-foreground mt-1">Horas</p>
                    </div>

                    <div className="space-y-2">
                        <div className="relative h-8 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                                className="h-full bg-blue-500 transition-all duration-500 ease-in-out"
                                style={{ width: `${weeklyProgress}%` }}
                            />
                            <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center text-sm font-bold text-white mix-blend-difference">
                                {weeklyPercentage.toFixed(2)}% de tu semana
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
