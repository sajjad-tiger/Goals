import { Language, MessageTone, MotivationSituation } from '../types';

export interface MotivationLine {
  id: string;
  situation: MotivationSituation;
  tone: MessageTone;
  en: string;
  ur: string;
  author?: string; // only for well-known public-domain quotes
}

/**
 * 108 original motivational lines written specifically for this app (in English & Urdu)
 * plus 6 clearly attributed public-domain quotes = 114 total lines.
 */
export const MOTIVATION_LIBRARY: MotivationLine[] = [
  // === START OF DAY (18 original) ===
  { id: 'sd-01', situation: 'start_day', tone: 'friendly', en: 'Pick one calm win to start, and let the rest follow.', ur: 'آغاز کے لیے ایک پُرسکون کام چنیں، باقی خود بخود آسان ہو جائے گا۔' },
  { id: 'sd-02', situation: 'start_day', tone: 'friendly', en: 'Today only asks for steady attention, not perfection.', ur: 'آج صرف توجہ مانگتا ہے، کمال نہیں۔' },
  { id: 'sd-03', situation: 'start_day', tone: 'friendly', en: 'A fresh morning is a clean desk for your mind.', ur: 'نئی صبح ذہن کے لیے ایک صاف میز کی مانند ہے۔' },
  { id: 'sd-04', situation: 'start_day', tone: 'friendly', en: 'Small steps taken early save heavy energy later.', ur: 'صبح کے چھوٹے قدم شام کی تھکن بچاتے ہیں۔' },
  { id: 'sd-05', situation: 'start_day', tone: 'friendly', en: 'Give your best hour to what matters most to you.', ur: 'اپنا بہترین وقت اس کام کو دیں جو واقعی اہم ہے۔' },
  { id: 'sd-06', situation: 'start_day', tone: 'friendly', en: 'Good morning — pace yourself and breathe between tasks.', ur: 'خوش آمدید — سکون سے چلیں اور کاموں کے بیچ سانس لیں۔' },
  { id: 'sd-07', situation: 'start_day', tone: 'motivating', en: 'Momentum starts the moment you finish the first tiny task.', ur: 'رفتار اُسی لمحے بنتی ہے جب پہلا چھوٹا کام مکمل ہوتا ہے۔' },
  { id: 'sd-08', situation: 'start_day', tone: 'motivating', en: 'Your future self is cheering for the next focused block.', ur: 'آپ کا آنے والا کل آج کی توجہ پر شکر گزار ہوگا۔' },
  { id: 'sd-09', situation: 'start_day', tone: 'motivating', en: 'Protect your morning from noise and build what lasts.', ur: 'اپنی صبح کو شور سے بچائیں اور دیرپا کام کی بنیاد رکھیں۔' },
  { id: 'sd-10', situation: 'start_day', tone: 'motivating', en: 'Today is a real vote for the person you want to become.', ur: 'آج کا دن آپ کی مطلوبہ شخصیت کے لیے ایک سچا قدم ہے۔' },
  { id: 'sd-11', situation: 'start_day', tone: 'motivating', en: 'Start before you feel ready; clarity shows up during the work.', ur: 'تیاری کے انتظار سے پہلے شروع کریں؛ وضاحت کام کے دوران ملتی ہے۔' },
  { id: 'sd-12', situation: 'start_day', tone: 'motivating', en: 'Quiet effort repeated daily outperforms loud bursts.', ur: 'روزانہ کی خاموش محنت وقتی جوش سے ہمیشہ جیت جاتی ہے۔' },
  { id: 'sd-13', situation: 'start_day', tone: 'minimal', en: 'Begin with what matters most.', ur: 'سب سے اہم کام سے آغاز کریں۔' },
  { id: 'sd-14', situation: 'start_day', tone: 'minimal', en: 'One clear priority at a time.', ur: 'ایک وقت میں ایک واضح ترجیح۔' },
  { id: 'sd-15', situation: 'start_day', tone: 'minimal', en: 'Steady beats rushed.', ur: 'ٹھہراؤ جلدبازی سے بہتر ہے۔' },
  { id: 'sd-16', situation: 'start_day', tone: 'minimal', en: 'Focus first, adjust later.', ur: 'پہلے توجہ، پھر ترتیب۔' },
  { id: 'sd-17', situation: 'start_day', tone: 'minimal', en: 'Make today lighter, not louder.', ur: 'آج کو ہلکا بنائیں، بھاری نہیں۔' },
  { id: 'sd-18', situation: 'start_day', tone: 'minimal', en: 'Show up for the next twenty minutes.', ur: 'اگلے بیس منٹ پوری توجہ سے دیں۔' },

  // === FINISHING A TASK (18 original) ===
  { id: 'ft-01', situation: 'finish_task', tone: 'friendly', en: 'Nice work — one less thing sitting on your mind.', ur: 'شاباش — ایک اور بوجھ ذہن سے اُتر گیا۔' },
  { id: 'ft-02', situation: 'finish_task', tone: 'friendly', en: 'Checked off cleanly. Enjoy that tiny bit of relief.', ur: 'صاف ستھرا مکمل ہوا۔ اس ہلکے سکون کو محسوس کریں۔' },
  { id: 'ft-03', situation: 'finish_task', tone: 'friendly', en: 'You made room for a calmer afternoon.', ur: 'آپ نے اپنے باقی دن کو زیادہ پُرسکون بنا لیا۔' },
  { id: 'ft-04', situation: 'finish_task', tone: 'friendly', en: 'That counted. Every quiet tick moves the needle.', ur: 'یہ شمار ہوا۔ ہر خاموش نشان فرق ڈالتا ہے۔' },
  { id: 'ft-05', situation: 'finish_task', tone: 'friendly', en: 'Well handled — take a quick stretch if you need one.', ur: 'خوب نبھایا — چاہیں تو تھوڑی دیر آرام کر لیں۔' },
  { id: 'ft-06', situation: 'finish_task', tone: 'friendly', en: 'Glad that one is behind you now.', ur: 'خوشی ہے کہ یہ کام اب پیچھے رہ گیا۔' },
  { id: 'ft-07', situation: 'finish_task', tone: 'motivating', en: 'Progress locked in. Keep the chain moving.', ur: 'ترقی محفوظ ہو گئی۔ یہ سلسلہ جاری رکھیں۔' },
  { id: 'ft-08', situation: 'finish_task', tone: 'motivating', en: 'You turned an intention into proof.', ur: 'آپ نے ارادے کو حقیقت میں بدل دیا۔' },
  { id: 'ft-09', situation: 'finish_task', tone: 'motivating', en: 'That single finish just nudged your bigger goals upward.', ur: 'اس ایک تکمیل نے آپ کے بڑے ہدف کو آگے بڑھا دیا۔' },
  { id: 'ft-10', situation: 'finish_task', tone: 'motivating', en: 'Trust grows every time you keep a promise to yourself.', ur: 'خود سے کیا ہر وعدہ پورا کرنے پر اعتماد بڑھتا ہے۔' },
  { id: 'ft-11', situation: 'finish_task', tone: 'motivating', en: 'Strong follow-through — keep riding this calm focus.', ur: 'عمدہ مستقل مزاجی — اسی پرسکون رفتار سے آگے بڑھیں۔' },
  { id: 'ft-12', situation: 'finish_task', tone: 'motivating', en: 'Finished beats planned every single day.', ur: 'مکمل کیا ہوا کام صرف منصوبے سے کہیں بہتر ہے۔' },
  { id: 'ft-13', situation: 'finish_task', tone: 'minimal', en: 'Done. Keep going.', ur: 'مکمل۔ آگے بڑھیں۔' },
  { id: 'ft-14', situation: 'finish_task', tone: 'minimal', en: 'Progress recorded.', ur: 'ترقی درج ہو گئی۔' },
  { id: 'ft-15', situation: 'finish_task', tone: 'minimal', en: 'One step closer.', ur: 'ایک قدم مزید قریب۔' },
  { id: 'ft-16', situation: 'finish_task', tone: 'minimal', en: 'Clean finish.', ur: 'عمدہ تکمیل۔' },
  { id: 'ft-17', situation: 'finish_task', tone: 'minimal', en: 'Well done.', ur: 'بہت خوب۔' },
  { id: 'ft-18', situation: 'finish_task', tone: 'minimal', en: 'Onward.', ur: 'جاری رکھیں۔' },

  // === STREAK MILESTONES (18 original) ===
  { id: 'st-01', situation: 'streak', tone: 'friendly', en: 'Look at that rhythm — you are building something gentle and real.', ur: 'کیا خوبصورت تسلسل ہے — یہ عادت واقعی مضبوط ہو رہی ہے۔' },
  { id: 'st-02', situation: 'streak', tone: 'friendly', en: 'Days lined up side by side tell a story of care.', ur: 'مسلسل دن آپ کی توجہ اور خودداری کی کہانی سناتے ہیں۔' },
  { id: 'st-03', situation: 'streak', tone: 'friendly', en: 'It is getting easier to simply show up, isn’t it?', ur: 'اب بس آغاز کرنا پہلے سے آسان لگ رہا ہے نا؟' },
  { id: 'st-04', situation: 'streak', tone: 'friendly', en: 'Your steady streak is proof that small habits really stick.', ur: 'آپ کا یہ تسلسل ثابت کرتا ہے کہ چھوٹی عادتیں جم جاتی ہیں۔' },
  { id: 'st-05', situation: 'streak', tone: 'friendly', en: 'Thank you for keeping faith with your daily routine.', ur: 'اپنی روزمرہ روٹین سے وفاداری کا شکریہ۔' },
  { id: 'st-06', situation: 'streak', tone: 'friendly', en: 'Quiet consistency looks really good on you.', ur: 'خاموش مستقل مزاجی آپ پر خوب سجتی ہے۔' },
  { id: 'st-07', situation: 'streak', tone: 'motivating', en: 'Discipline is turning into second nature day by day.', ur: 'نظم و ضبط دن بہ دن آپ کی فطرت بن رہا ہے۔' },
  { id: 'st-08', situation: 'streak', tone: 'motivating', en: 'You just earned another link in an unshakeable habit.', ur: 'آپ نے ایک مضبوط عادت میں ایک اور کڑی جوڑ دی۔' },
  { id: 'st-09', situation: 'streak', tone: 'motivating', en: 'Compounding is invisible at first — until suddenly it isn’t.', ur: 'مسلسل محنت پہلے نظر نہیں آتی، پھر یکدم کمال دکھاتی ہے۔' },
  { id: 'st-10', situation: 'streak', tone: 'motivating', en: 'Your streak wasn’t lucky. It was built by showing up.', ur: 'یہ سلسلہ اتفاق نہیں، آپ کی مستقل مزاجی کا ثمر ہے۔' },
  { id: 'st-11', situation: 'streak', tone: 'motivating', en: 'Keep protecting this habit like an important appointment.', ur: 'اس عادت کی حفاظت ایک اہم ملاقات کی طرح کریں۔' },
  { id: 'st-12', situation: 'streak', tone: 'motivating', en: 'Long streaks are built from ordinary days done well.', ur: 'لمبے تسلسل عام دنوں کو اچھا گزارنے سے بنتے ہیں۔' },
  { id: 'st-13', situation: 'streak', tone: 'minimal', en: 'Rhythm holds.', ur: 'تسلسل قائم ہے۔' },
  { id: 'st-14', situation: 'streak', tone: 'minimal', en: 'Consistent and steady.', ur: 'مستقل اور پُرسکون۔' },
  { id: 'st-15', situation: 'streak', tone: 'minimal', en: 'Chain intact.', ur: 'سلسلہ محفوظ ہے۔' },
  { id: 'st-16', situation: 'streak', tone: 'minimal', en: 'Habit deepening.', ur: 'عادت پختہ ہو رہی ہے۔' },
  { id: 'st-17', situation: 'streak', tone: 'minimal', en: 'Kept showing up.', ur: 'آتے رہے، کرتے رہے۔' },
  { id: 'st-18', situation: 'streak', tone: 'minimal', en: 'Strong streak.', ur: 'عمدہ تسلسل۔' },

  // === MISSED DAY (18 original — warm, zero shame) ===
  { id: 'md-01', situation: 'missed_day', tone: 'friendly', en: 'A quiet pause doesn’t erase the days you showed up.', ur: 'ایک دن کا وقفہ آپ کی پچھلی محنت کو نہیں مٹاتا۔' },
  { id: 'md-02', situation: 'missed_day', tone: 'friendly', en: 'Life happens. Just pick up the next gentle step today.', ur: 'زندگی میں اونچ نیچ آتی ہے۔ آج بس اگلا آسان قدم اٹھائیں۔' },
  { id: 'md-03', situation: 'missed_day', tone: 'friendly', en: 'One missed day is forgiven here — start fresh right where you are.', ur: 'ایک چھوٹا دن معاف ہے — جہاں ہیں وہیں سے نئی شروعات کریں۔' },
  { id: 'md-04', situation: 'missed_day', tone: 'friendly', en: 'Rest is part of steady progress, never the opposite of it.', ur: 'آرام مسلسل ترقی کا حصہ ہے، اس کا دشمن نہیں۔' },
  { id: 'md-05', situation: 'missed_day', tone: 'friendly', en: 'No guilt needed. Simply decide what fits today.', ur: 'پچھتاوے کی ضرورت نہیں۔ صرف یہ دیکھیں کہ آج کیا ممکن ہے۔' },
  { id: 'md-06', situation: 'missed_day', tone: 'friendly', en: 'Yesterday is closed. Today has plenty of room.', ur: 'کل کا صفحہ بند ہو گیا۔ آج میں کافی گنجائش ہے۔' },
  { id: 'md-07', situation: 'missed_day', tone: 'motivating', en: 'Never miss twice — a tiny restart beats waiting for Monday.', ur: 'لگاتار دو بار نہ چھوڑیں — پیر کے انتظار سے چھوٹا آغاز بہتر ہے۔' },
  { id: 'md-08', situation: 'missed_day', tone: 'motivating', en: 'Comedians, athletes, and builders all reset fast. So can you.', ur: 'ہر کامیاب انسان تیزی سے واپس آتا ہے۔ آپ بھی آ سکتے ہیں۔' },
  { id: 'md-09', situation: 'missed_day', tone: 'motivating', en: 'Shrink today’s step in half and win the comeback.', ur: 'آج کا قدم آدھا کر دیں اور واپسی کی جیت درج کریں۔' },
  { id: 'md-10', situation: 'missed_day', tone: 'motivating', en: 'Your streak rule forgives a slip because you are human.', ur: 'ہمارا نظام ایک دن معاف کرتا ہے کیونکہ ہم سب انسان ہیں۔' },
  { id: 'md-11', situation: 'missed_day', tone: 'motivating', en: 'What matters most is how kindly you return.', ur: 'سب سے اہم یہ ہے کہ آپ کتنی نرمی سے واپس آتے ہیں۔' },
  { id: 'md-12', situation: 'missed_day', tone: 'motivating', en: 'One five-minute win today puts you right back in motion.', ur: 'آج پانچ منٹ کی ایک کامیابی آپ کو واپس رفتار میں لے آئے گی۔' },
  { id: 'md-13', situation: 'missed_day', tone: 'minimal', en: 'Reset gently. Continue.', ur: 'نرمی سے دوبارہ آغاز کریں۔' },
  { id: 'md-14', situation: 'missed_day', tone: 'minimal', en: 'One day off is okay.', ur: 'ایک دن کا وقفہ ٹھیک ہے۔' },
  { id: 'md-15', situation: 'missed_day', tone: 'minimal', en: 'Resume with one small step.', ur: 'ایک چھوٹے قدم سے واپس آئیں۔' },
  { id: 'md-16', situation: 'missed_day', tone: 'minimal', en: 'Today is a fresh start.', ur: 'آج نئی شروعات ہے۔' },
  { id: 'md-17', situation: 'missed_day', tone: 'minimal', en: 'Keep moving forward.', ur: 'آگے بڑھتے رہیں۔' },
  { id: 'md-18', situation: 'missed_day', tone: 'minimal', en: 'Lighter plan today.', ur: 'آج ہلکا منصوبہ رکھیں۔' },

  // === FINISHING A GOAL (18 original) ===
  { id: 'fg-01', situation: 'finish_goal', tone: 'friendly', en: 'You really did it — pause and enjoy what you built.', ur: 'آپ نے واقعی کر دکھایا — رُکیں اور اس لمحے کی خوشی منائیں۔' },
  { id: 'fg-02', situation: 'finish_goal', tone: 'friendly', en: 'From an idea in your notes to a finished chapter. Wonderful.', ur: 'ایک خیال سے مکمل کامیابی تک کا سفر۔ بہت مبارک۔' },
  { id: 'fg-03', situation: 'finish_goal', tone: 'friendly', en: 'Give yourself real credit before choosing the next goal.', ur: 'اگلا ہدف چننے سے پہلے اپنی اس محنت کو دل سے سراہیں۔' },
  { id: 'fg-04', situation: 'finish_goal', tone: 'friendly', en: 'Your patience paid off beautifully.', ur: 'آپ کے صبر اور تسلسل نے خوبصورت پھل دیا۔' },
  { id: 'fg-05', situation: 'finish_goal', tone: 'friendly', en: 'A goal finished is a gift to your peace of mind.', ur: 'مکمل ہدف ذہنی سکون کا ایک بہترین تحفہ ہے۔' },
  { id: 'fg-06', situation: 'finish_goal', tone: 'friendly', en: 'Celebrate simply — you earned this moment.', ur: 'سادگی سے خوشی منائیں — آپ اس لمحے کے حقدار ہیں۔' },
  { id: 'fg-07', situation: 'finish_goal', tone: 'motivating', en: 'Proof that steady daily choices move big horizons.', ur: 'یہ ثبوت ہے کہ روز کے چھوٹے فیصلے بڑے اہداف ہلا دیتے ہیں۔' },
  { id: 'fg-08', situation: 'finish_goal', tone: 'motivating', en: 'Remember this feeling the next time a goal feels distant.', ur: 'جب اگلا ہدف دور لگے تو آج کے اس احساس کو یاد رکھیں۔' },
  { id: 'fg-09', situation: 'finish_goal', tone: 'motivating', en: 'You just raised the bar on what you know you can finish.', ur: 'آپ نے اپنی استطاعت کا ایک نیا معیار قائم کر دیا۔' },
  { id: 'fg-10', situation: 'finish_goal', tone: 'motivating', en: 'Milestone reached, confidence doubled.', ur: 'سنگِ میل سر ہوا، خود اعتمادی دوگنی ہوئی۔' },
  { id: 'fg-11', situation: 'finish_goal', tone: 'motivating', en: 'Every quiet task led straight to this finish line.', ur: 'ہر خاموش کام سیدھا آپ کو اس کامیابی تک لایا۔' },
  { id: 'fg-12', situation: 'finish_goal', tone: 'motivating', en: 'Archive this win proudly and carry the momentum forward.', ur: 'اس جیت کو فخر سے محفوظ کریں اور رفتار جاری رکھیں۔' },
  { id: 'fg-13', situation: 'finish_goal', tone: 'minimal', en: 'Goal complete.', ur: 'ہدف مکمل۔' },
  { id: 'fg-14', situation: 'finish_goal', tone: 'minimal', en: 'Milestone achieved.', ur: 'سنگِ میل حاصل ہوا۔' },
  { id: 'fg-15', situation: 'finish_goal', tone: 'minimal', en: 'Well earned.', ur: 'خوب محنت، خوب نتیجہ۔' },
  { id: 'fg-16', situation: 'finish_goal', tone: 'minimal', en: 'Horizon moved.', ur: 'مقصد پورا ہوا۔' },
  { id: 'fg-17', situation: 'finish_goal', tone: 'minimal', en: 'Promise kept.', ur: 'وعدہ پورا ہوا۔' },
  { id: 'fg-18', situation: 'finish_goal', tone: 'minimal', en: 'Finished.', ur: 'مکمل ہوا۔' },

  // === WEEKLY REVIEW (18 original) ===
  { id: 'wr-01', situation: 'weekly_review', tone: 'friendly', en: 'Notice what worked this week before thinking about what didn’t.', ur: 'جو نہیں ہو سکا اس سے پہلے یہ دیکھیں کہ اس ہفتے کیا اچھا ہوا۔' },
  { id: 'wr-02', situation: 'weekly_review', tone: 'friendly', en: 'A five-minute review clears space for a calmer new week.', ur: 'پانچ منٹ کا جائزہ آنے والے ہفتے کو زیادہ پُرسکون بناتا ہے۔' },
  { id: 'wr-03', situation: 'weekly_review', tone: 'friendly', en: 'Every honest reflection is a kindness to your future self.', ur: 'ہر سچا جائزہ آپ کے آنے والے وقت پر احسان ہے۔' },
  { id: 'wr-04', situation: 'weekly_review', tone: 'friendly', en: 'What drained your energy, and what gave it back?', ur: 'کس چیز نے توانائی لی اور کس نے سکون واپس دیا؟' },
  { id: 'wr-05', situation: 'weekly_review', tone: 'friendly', en: 'Keep the habits that felt light and adjust the heavy ones.', ur: 'آسان عادتیں برقرار رکھیں اور مشکل کو ہلکا کریں۔' },
  { id: 'wr-06', situation: 'weekly_review', tone: 'friendly', en: 'Progress over a week matters more than any single busy day.', ur: 'پورے ہفتے کی رفتار کسی ایک مصروف دن سے زیادہ اہم ہے۔' },
  { id: 'wr-07', situation: 'weekly_review', tone: 'motivating', en: 'Patterns only become visible when you step back to look.', ur: 'عادات کا نقشہ تب واضح ہوتا ہے جب آپ رُک کر جائزہ لیتے ہیں۔' },
  { id: 'wr-08', situation: 'weekly_review', tone: 'motivating', en: 'Pick one lesson to keep and one distraction to drop.', ur: 'ایک سبق سنبھالیں اور ایک غیر ضروری کام چھوڑ دیں۔' },
  { id: 'wr-09', situation: 'weekly_review', tone: 'motivating', en: 'Reflection turns effort into wisdom.', ur: 'غور و فکر محنت کو حکمت میں بدل دیتا ہے۔' },
  { id: 'wr-10', situation: 'weekly_review', tone: 'motivating', en: 'Trim the clutter so next week’s big goal gets clear air.', ur: 'اضافی کام کم کریں تاکہ اگلے ہفتے کا بڑا ہدف کھل کر سامنے آئے۔' },
  { id: 'wr-11', situation: 'weekly_review', tone: 'motivating', en: 'Measure direction, not just speed.', ur: 'صرف رفتار نہیں، سمت بھی ناپیں۔' },
  { id: 'wr-12', situation: 'weekly_review', tone: 'motivating', en: 'One honest tweak each week compounds into a transformed year.', ur: 'ہر ہفتے کی ایک سچی بہتری پورے سال کو بدل دیتی ہے۔' },
  { id: 'wr-13', situation: 'weekly_review', tone: 'minimal', en: 'Pause, learn, plan.', ur: 'رُکیں، سیکھیں، منصوبہ بنائیں۔' },
  { id: 'wr-14', situation: 'weekly_review', tone: 'minimal', en: 'Keep what works.', ur: 'جو کارآمد ہے اسے رکھیں۔' },
  { id: 'wr-15', situation: 'weekly_review', tone: 'minimal', en: 'Review calmly.', ur: 'سکون سے جائزہ لیں۔' },
  { id: 'wr-16', situation: 'weekly_review', tone: 'minimal', en: 'Notice the pattern.', ur: 'رجحان پر غور کریں۔' },
  { id: 'wr-17', situation: 'weekly_review', tone: 'minimal', en: 'Simplify next week.', ur: 'اگلے ہفتے کو سادہ رکھیں۔' },
  { id: 'wr-18', situation: 'weekly_review', tone: 'minimal', en: 'Reset and align.', ur: 'ترتیب دیں اور آگے بڑھیں۔' },

  // === PUBLIC-DOMAIN QUOTES WITH ATTRIBUTION (6 classics) ===
  {
    id: 'pd-01',
    situation: 'start_day',
    tone: 'friendly',
    en: 'The journey of a thousand miles begins with a single step.',
    ur: 'ہزار میل کا سفر بھی ایک قدم سے شروع ہوتا ہے۔',
    author: 'Lao Tzu',
  },
  {
    id: 'pd-02',
    situation: 'finish_task',
    tone: 'motivating',
    en: 'Well begun is half done.',
    ur: 'اچھا آغاز آدھا کام مکمل ہونے کے برابر ہے۔',
    author: 'Aristotle',
  },
  {
    id: 'pd-03',
    situation: 'streak',
    tone: 'motivating',
    en: 'Little strokes fell great oaks.',
    ur: 'چھوٹے مسلسل وار بڑے درخت بھی گرا دیتے ہیں۔',
    author: 'Benjamin Franklin',
  },
  {
    id: 'pd-04',
    situation: 'missed_day',
    tone: 'friendly',
    en: 'Fall seven times, stand up eight.',
    ur: 'سات بار گریں، آٹھویں بار پھر کھڑے ہوں۔',
    author: 'Japanese Proverb',
  },
  {
    id: 'pd-05',
    situation: 'finish_goal',
    tone: 'friendly',
    en: 'What we hope ever to do with ease, we must learn first to do with diligence.',
    ur: 'جو کام ہم آسانی سے کرنا چاہتے ہیں، پہلے اسے مستقل مزاجی سے سیکھنا ہوگا۔',
    author: 'Samuel Johnson',
  },
  {
    id: 'pd-06',
    situation: 'weekly_review',
    tone: 'minimal',
    en: 'Know thyself.',
    ur: 'اپنے آپ کو پہچانو۔',
    author: 'Socrates',
  },
];

export function pickMotivationLine(options: {
  situation: MotivationSituation;
  tone: MessageTone;
  lastId?: string;
  seedIndex?: number;
  customLines?: MotivationLine[];
  enabledSets?: Array<'built_in' | 'public_domain' | 'custom'>;
  favoriteIds?: string[];
  preferFavorites?: boolean;
}): MotivationLine {
  const {
    situation,
    tone,
    lastId,
    seedIndex,
    customLines = [],
    enabledSets = ['built_in', 'public_domain', 'custom'],
    favoriteIds = [],
    preferFavorites = false,
  } = options;

  const setSet = new Set(enabledSets);
  const builtInPool = MOTIVATION_LIBRARY.filter((m) =>
    m.author ? setSet.has('public_domain') : setSet.has('built_in')
  );
  const customPool = setSet.has('custom') ? customLines : [];
  const combined = [...builtInPool, ...customPool];
  const universe = combined.length > 0 ? combined : MOTIVATION_LIBRARY;

  if (preferFavorites && favoriteIds.length > 0) {
    const favSet = new Set(favoriteIds);
    const favs = universe.filter((m) => favSet.has(m.id));
    if (favs.length > 0) {
      const noRepeat = favs.filter((m) => m.id !== lastId);
      const pool = noRepeat.length > 0 ? noRepeat : favs;
      return pool[
        typeof seedIndex === 'number'
          ? Math.abs(Math.floor(seedIndex)) % pool.length
          : Math.floor(Math.random() * pool.length)
      ];
    }
  }

  let pool = universe.filter(
    (m) => m.situation === situation && m.tone === tone
  );
  if (pool.length === 0) {
    pool = universe.filter((m) => m.situation === situation);
  }
  if (pool.length === 0) {
    pool = universe;
  }
  const withoutLast = pool.filter((m) => m.id !== lastId);
  const candidates = withoutLast.length > 0 ? withoutLast : pool;

  if (typeof seedIndex === 'number' && Number.isFinite(seedIndex)) {
    const idx = Math.abs(Math.floor(seedIndex)) % candidates.length;
    return candidates[idx];
  }
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

export function formatMotivation(
  line: MotivationLine,
  lang: Language,
  userName?: string
): { text: string; author?: string } {
  const text = lang === 'ur' ? line.ur : line.en;
  if (userName && !line.author && line.tone === 'friendly') {
    const prefix = lang === 'ur' ? `${userName}، ` : `${userName}, `;
    const lowerFirst =
      lang === 'en' && /^[A-Z][a-z]/.test(text) && !text.startsWith('I ')
        ? text.charAt(0).toLowerCase() + text.slice(1)
        : text;
    return { text: `${prefix}${lowerFirst}` };
  }
  return { text, author: line.author };
}
