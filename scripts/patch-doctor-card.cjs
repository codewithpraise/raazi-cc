const fs = require('fs');

const path = 'd:/raazi/raazi-platform/src/components/ui/DoctorCard.tsx';
let code = fs.readFileSync(path, 'utf8');

// Update formatDoctorCardTiming
code = code.replace(
  `  const resolved = resolveDoctorScheduleForDate(doctor, undefined, isUrdu)
  return resolved.todayTimingDisplay || resolved.fullScheduleSummary || ''`,
  `  const resolved = resolveDoctorScheduleForDate(doctor, undefined, isUrdu)
  return resolved.weeklyTimingDisplay || resolved.todayTimingDisplay || resolved.fullScheduleSummary || ''`
);

// Replace lines 332-377 with color-coded OT Day (Red), On Leave (Yellow), and simple OPD timings (Green)
const targetBlock = `{/* 3. OPD Schedule / WhatsApp Channel Link */}
            <div className="flex items-center gap-1.5 text-xs text-neutral-600 dark:text-zinc-300 min-h-[1.25rem] min-w-0 overflow-hidden">
              <Clock className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400 shrink-0" />
              {schedule.hasScheduleToday && schedule.todayTimingDisplay ? (
                <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
                  {schedule.statusType !== 'ot_day' &&
                   !schedule.todayTimingDisplay.toLowerCase().includes('theater') &&
                   !schedule.todayTimingDisplay.toLowerCase().includes('ot day') && (
                    <span className={cn('text-neutral-500 dark:text-zinc-400 font-medium shrink-0 text-xs', isUrdu && 'font-urdu')}>
                      {isUrdu ? 'او پی ڈی:' : 'OPD:'}
                    </span>
                  )}
                  <span
                    className={cn(
                      'font-normal text-neutral-600 dark:text-zinc-300 text-xs sm:text-[13px] tracking-tight whitespace-nowrap truncate select-all',
                      isUrdu && 'font-urdu'
                    )}
                    title={schedule.todayTimingDisplay}
                  >
                    {schedule.todayTimingDisplay}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden">
                  <span className={cn('text-neutral-500 dark:text-zinc-400 font-medium shrink-0 text-xs', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'او پی ڈی اوقات:' : 'OPD Timings:'}
                  </span>
                  <a
                    href={WHATSAPP_TIMINGS_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      'group/wa inline-flex items-center gap-1 font-semibold text-[#0061af] dark:text-sky-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap truncate text-xs',
                      isUrdu && 'font-urdu'
                    )}
                    title={isUrdu ? 'واٹس ایپ چینل پر اوقات کار دیکھیں' : 'View Timings on WhatsApp Channel'}
                  >
                    <span className="underline underline-offset-2 decoration-[#0061af]/40 group-hover/wa:decoration-emerald-500 whitespace-nowrap truncate">
                      {isUrdu ? 'واٹس ایپ پر دیکھیں' : 'View on WhatsApp'}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-70 group-hover/wa:opacity-100 group-hover/wa:translate-x-0.5 group-hover/wa:-translate-y-0.5 transition-all" />
                  </a>
                </div>
              )}
            </div>`;

const replacementBlock = `{/* 3. OPD Schedule / Clinical Day Status (OT Day in Red, On Leave in Yellow, OPD Timings in Green) */}
            <div className="flex items-center gap-1.5 text-xs min-h-[1.25rem] min-w-0 overflow-hidden">
              {schedule.statusType === 'ot_day' ? (
                // ── CASE 1: OT DAY (ENTIRE LINE IN RED, NO 'OPD:' PREFIX) ──
                <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden text-rose-600 dark:text-rose-400">
                  <Clock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span
                    className={cn(
                      'font-bold text-xs sm:text-[13px] tracking-tight whitespace-nowrap truncate select-all text-rose-600 dark:text-rose-400',
                      isUrdu && 'font-urdu'
                    )}
                    title={isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'}
                  >
                    {isUrdu ? 'آپریشن تھیٹر ڈے (او ٹی ڈے)' : 'Operation Theater (OT) Day'}
                  </span>
                </div>
              ) : schedule.statusType === 'on_leave' ? (
                // ── CASE 2: ON LEAVE (ENTIRE LINE IN YELLOW/AMBER) ──
                <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden text-amber-600 dark:text-amber-400">
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className={cn('font-bold shrink-0 text-xs text-amber-600 dark:text-amber-400', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'او پی ڈی:' : 'OPD:'}
                  </span>
                  <span
                    className={cn(
                      'font-bold text-xs sm:text-[13px] tracking-tight whitespace-nowrap truncate select-all text-amber-600 dark:text-amber-400',
                      isUrdu && 'font-urdu'
                    )}
                    title={isUrdu ? 'چھٹی پر' : 'On Leave'}
                  >
                    {isUrdu ? 'چھٹی پر' : 'On Leave'}
                  </span>
                </div>
              ) : schedule.hasAnyConfiguredSchedule && (schedule.weeklyTimingDisplay || schedule.todayTimingDisplay || schedule.fullScheduleSummary) ? (
                // ── CASE 3: SIMPLE OPD TIMINGS (ENTIRE LINE IN GREEN) ──
                <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden text-emerald-700 dark:text-emerald-400">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className={cn('font-semibold shrink-0 text-xs text-emerald-700 dark:text-emerald-400', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'او پی ڈی:' : 'OPD:'}
                  </span>
                  <span
                    className={cn(
                      'font-semibold text-xs sm:text-[13px] tracking-tight whitespace-nowrap truncate select-all text-emerald-700 dark:text-emerald-400',
                      isUrdu && 'font-urdu'
                    )}
                    title={schedule.weeklyTimingDisplay || schedule.todayTimingDisplay || schedule.fullScheduleSummary || ''}
                  >
                    {schedule.weeklyTimingDisplay || schedule.todayTimingDisplay || schedule.fullScheduleSummary}
                  </span>
                </div>
              ) : (
                // ── CASE 4: UNCONFIGURED FALLBACK (WHATSAPP CHANNEL) ──
                <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden text-neutral-600 dark:text-zinc-300">
                  <Clock className="w-3.5 h-3.5 text-[#0061af] dark:text-sky-400 shrink-0" />
                  <span className={cn('text-neutral-500 dark:text-zinc-400 font-medium shrink-0 text-xs', isUrdu && 'font-urdu')}>
                    {isUrdu ? 'او پی ڈی اوقات:' : 'OPD Timings:'}
                  </span>
                  <a
                    href={WHATSAPP_TIMINGS_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      'group/wa inline-flex items-center gap-1 font-semibold text-[#0061af] dark:text-sky-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap truncate text-xs',
                      isUrdu && 'font-urdu'
                    )}
                    title={isUrdu ? 'واٹس ایپ چینل پر اوقات کار دیکھیں' : 'View Timings on WhatsApp Channel'}
                  >
                    <span className="underline underline-offset-2 decoration-[#0061af]/40 group-hover/wa:decoration-emerald-500 whitespace-nowrap truncate">
                      {isUrdu ? 'واٹس ایپ پر دیکھیں' : 'View on WhatsApp'}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-70 group-hover/wa:opacity-100 group-hover/wa:translate-x-0.5 group-hover/wa:-translate-y-0.5 transition-all" />
                  </a>
                </div>
              )}
            </div>`;

const normalizedCode = code.replace(/\r\n/g, '\n');
const normalizedTarget = targetBlock.replace(/\r\n/g, '\n');

if (!normalizedCode.includes(normalizedTarget)) {
  console.error('Target block not found in DoctorCard.tsx');
  process.exit(1);
}

const finalCode = normalizedCode.replace(normalizedTarget, replacementBlock);
fs.writeFileSync(path, finalCode, 'utf8');
console.log('Successfully updated DoctorCard.tsx with color-coded status and weekly schedule');

