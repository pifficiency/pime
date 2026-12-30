(() => {
  'use strict';

  const STORE_KEY = 'beijingClockPlanner.v1';
  const TOOLS_KEY = 'beijingClockTools.v1';
  const MAX_TEXT = 200;
  const MAX_ALARM_LABEL = 30;
  const COUNTDOWN_DEFAULT_MS = 25 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const MAX_PLANS_PER_DAY = 500;
  const IMPORT_PREVIEW_LIMIT = 80;
  const FREE_MAX_ALARMS = 3;
  const FREE_MAX_PLANS_PER_DAY = 5;
  const LICENSE_KEY_PREFIX = 'PIME1-';

  // 高级版授权（离线校验，无网络请求）。
  // 激活码由作者生成，本程序不收集、不上传任何信息。
  function getPremiumInfo() {
    try {
      const raw = window.localStorage.getItem('pime.license.v1');
      if (!raw) return { plan: 'free', code: '' };
      const parsed = JSON.parse(raw);
      if (parsed && parsed.plan === 'pro' && typeof parsed.code === 'string' && isValidLicenseCode(parsed.code)) {
        return { plan: 'pro', code: parsed.code };
      }
    } catch (error) {}
    return { plan: 'free', code: '' };
  }

  function isValidLicenseCode(code) {
    if (typeof code !== 'string') return false;
    const normalized = code.trim().toUpperCase();
    if (!normalized.startsWith(LICENSE_KEY_PREFIX)) return false;
    const body = normalized.slice(LICENSE_KEY_PREFIX.length);
    if (!/^[A-Z0-9]{12,}$/.test(body)) return false;
    // 校验位：用简单加权算法，防止随意输入的假码
    let sum = 0;
    for (let i = 0; i < body.length; i += 1) {
      sum += body.charCodeAt(i) * (i + 1);
    }
    return sum % 7 === 0;
  }

  function isPremium() {
    return getPremiumInfo().plan === 'pro';
  }

  const DEFAULT_SETTINGS = {
    timeZone: 'Asia/Shanghai',
    lang: 'zh',
    theme: 'dark',
    dnd: false,
    keepAwake: true
  };

  const TIMEZONES = [
    { id: 'Asia/Shanghai', zh: '北京', en: 'Beijing' },
    { id: 'Asia/Hong_Kong', zh: '香港', en: 'Hong Kong' },
    { id: 'Asia/Tokyo', zh: '东京', en: 'Tokyo' },
    { id: 'Asia/Singapore', zh: '新加坡', en: 'Singapore' },
    { id: 'Asia/Kolkata', zh: '新德里', en: 'New Delhi' },
    { id: 'Asia/Dubai', zh: '迪拜', en: 'Dubai' },
    { id: 'Europe/Moscow', zh: '莫斯科', en: 'Moscow' },
    { id: 'Europe/Berlin', zh: '柏林', en: 'Berlin' },
    { id: 'Europe/Paris', zh: '巴黎', en: 'Paris' },
    { id: 'Europe/London', zh: '伦敦', en: 'London' },
    { id: 'America/New_York', zh: '纽约', en: 'New York' },
    { id: 'America/Toronto', zh: '多伦多', en: 'Toronto' },
    { id: 'America/Chicago', zh: '芝加哥', en: 'Chicago' },
    { id: 'America/Denver', zh: '丹佛', en: 'Denver' },
    { id: 'America/Los_Angeles', zh: '洛杉矶', en: 'Los Angeles' },
    { id: 'America/Vancouver', zh: '温哥华', en: 'Vancouver' },
    { id: 'Australia/Sydney', zh: '悉尼', en: 'Sydney' },
    { id: 'Pacific/Auckland', zh: '奥克兰', en: 'Auckland' },
    { id: 'UTC', zh: '协调世界时', en: 'UTC' }
  ];

  const WEEKDAYS = {
    zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };

  const CALENDAR_WEEKDAYS = {
    zh: ['日', '一', '二', '三', '四', '五', '六'],
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  };

  const I18N = {
    zh: {
      'app.title': 'Pime · 每日计划',
      'app.brand': 'Pime',
      'clock.now': '当前时间',
      'clock.aria': '{city}的当前时间',
      'clock.dayProgress': '今日已过 {percent}%',
      'plan.eyebrow': '每日计划',
      'plan.today': '今天',
      'plan.prevDayTitle': '前一天',
      'plan.prevDayAria': '查看前一天的计划',
      'plan.nextDayTitle': '后一天',
      'plan.nextDayAria': '查看后一天的计划',
      'plan.dateNavAria': '切换计划日期',
      'plan.progressAria': '计划完成进度',
      'plan.listAria': '计划列表',
      'plan.progress': '{done} / {total} 已完成',
      'plan.emptyToday': '今天还没有计划',
      'plan.emptyOther': '这一天还没有计划',
      'plan.emptySub': '在下方写下第一件想完成的事',
      'plan.inputPlaceholder': '写下一件想完成的事，按 Enter 添加…',
      'plan.add': '添加',
      'plan.addAria': '添加一条计划',
      'plan.footer': '计划自动保存在本机浏览器',
      'plan.backToToday': '回到今天',
      'plan.aria.markDone': '将“{text}”标记为已完成',
      'plan.aria.markUndone': '将“{text}”标记为未完成',
      'plan.aria.delete': '删除“{text}”',
      'plan.aria.deleteTitle': '删除',
      'import.open': '导入计划',
      'import.openTitle': '从 Excel / Word / PDF 导入计划',
      'calendar.title': '日历',
      'calendar.subtitle': '圆点标出有计划的日期',
      'calendar.openAria': '打开日历',
      'calendar.openDateAria': '打开日历：{date}',
      'calendar.closeAria': '关闭日历',
      'calendar.closeTitle': '关闭日历',
      'calendar.prevMonthAria': '上个月',
      'calendar.prevMonthTitle': '上个月',
      'calendar.nextMonthAria': '下个月',
      'calendar.nextMonthTitle': '下个月',
      'calendar.today': '今天',
      'calendar.todayTitle': '回到今天',
      'calendar.legendPlans': '有安排',
      'calendar.legendToday': '今天',
      'calendar.dayAriaNone': '{date}，没有安排',
      'calendar.dayAriaOne': '{date}，1 项安排',
      'calendar.dayAriaMany': '{date}，{count} 项安排',
      'calendar.batchDelete': '批量删除',
      'calendar.batchSubtitle': '选择有安排的日期，批量删除当天计划',
      'calendar.batchGroup': '批量删除计划',
      'calendar.batchHint': '点有安排的日期进行多选',
      'calendar.batchSelectAll': '全选',
      'calendar.batchClearAll': '取消全选',
      'calendar.batchSelectAllTitle': '全选当前月全部有安排的日期',
      'calendar.batchClearAllTitle': '取消全选当前月全部已选日期',
      'calendar.batchSelected': '已选 {days} 天，共 {count} 条计划',
      'calendar.batchDeleteSelected': '删除选中',
      'calendar.batchConfirm': '确定删除这 {days} 天的 {count} 条计划？此操作不可撤销。',
      'calendar.batchBack': '返回',
      'calendar.batchConfirmDelete': '确认删除',
      'calendar.batchDeleted': '已删除 {days} 天的 {count} 条计划',
      'calendar.batchDeleteFailed': '删除失败：浏览器无法保存数据',
      'import.eyebrow': '计划导入',
      'import.title': '导入计划',
      'import.subtitle': '支持 Excel、Word 和 PDF',
      'import.closeAria': '关闭导入',
      'import.closeTitle': '关闭导入',
      'import.localNote': '文件只在本机浏览器中读取，不会上传。',
      'import.chooseFile': '选择文件',
      'import.formats': 'Excel：.xlsx / .xls / .csv　Word：.docx　PDF：.pdf',
      'import.noFile': '尚未选择文件',
      'import.modeTitle': '导入方式',
      'import.modeDates': '按文件中的日期',
      'import.modeDatesHint': '没有写日期的项目会导入到当前选中的日期。',
      'import.modeCurrent': '全部导入到当前日期',
      'import.modeCurrentDate': '当前选中：{date}',
      'import.previewEmpty': '选择文件后会在这里显示可以导入的计划。',
      'import.parsing': '正在读取文件…',
      'import.summaryReady': '准备导入 {count} 条，涉及 {days} 个日期',
      'import.summarySkipped': '跳过 {count} 条重复或超限计划',
      'import.summaryNoNew': '没有新增计划（可能已经存在）',
      'import.previewMore': '仅预览前 {shown} 条，共 {total} 条',
      'import.unsupported': '不支持这个文件类型。请选择 Excel（.xlsx / .xls / .csv）、Word（.docx）或 PDF（.pdf）。',
      'import.legacyDoc': '旧版 .doc 文件无法直接读取，请在 Word 中另存为 .docx 后再导入。',
      'import.loadFailed': '解析组件加载失败，请确认 vendor 文件夹完整。',
      'import.readFailed': '读取文件失败，请确认文件没有损坏或受密码保护。',
      'import.pdfPassword': '这个 PDF 受密码保护，无法读取。',
      'import.noText': '没有读取到可导入的计划。请检查文件内容；扫描版 PDF 需要先进行文字识别。',
      'import.noTextPdf': '没有从 PDF 中读取到文字。如果是扫描版 PDF，请先进行文字识别。',
      'import.import': '导入',
      'import.template': '下载 Excel 模板',
      'import.templateDone': '模板已生成',
      'import.templateFailed': '模板生成失败',
      'import.templateSheet': '计划',
      'import.templateDate': '日期',
      'import.templatePlan': '计划',
      'import.templateStatus': '状态',
      'import.templateExample1': '示例：阅读 30 分钟',
      'import.templateExample2': '示例：整理今日笔记',
      'import.templateExample3': '示例：完成周计划复盘',
      'import.templateDoneStatus': '已完成',
      'import.templateFileName': '计划导入模板.xlsx',
      'import.guideTitle': '格式说明',
      'import.guideExcel': 'Excel：用「日期」「计划」两列，一行一条计划；「状态」列可选；会读取所有工作表。',
      'import.guideDoc': 'Word / PDF：日期单独一行作为标题，下面每行一条计划；也可以每行以日期开头。',
      'import.guideDates': '日期支持 2026-12-24、2026年12月24日、12月24日；没有年份时使用当前选中日期的年份。',
      'import.guideLegacy': '旧版 .doc 请先另存为 .docx；扫描图片型 PDF 无法提取文字。',
      'import.done': '已导入 {count} 条计划',
      'import.doneSkipped': '已导入 {count} 条计划，跳过 {skipped} 条重复',
      'premium.limitRequired': '免费版每天最多 5 条计划，更多请升级高级版',
      'premium.alarmLimit': '免费版最多 3 个闹钟，更多请升级高级版',
      'premium.title': '高级版',
      'premium.freeHint': '当前：免费版（每天最多 5 条计划、3 个闹钟）。高级版解锁：500 条/天、无限闹钟。',
      'premium.proHint': '当前：高级版已激活。已解锁：每天最多 500 条计划、无限闹钟。',
      'premium.codeLabel': '激活码',
      'premium.codePlaceholder': 'PIME1-XXXX',
      'premium.activate': '激活',
      'premium.codeHint': '离线激活，不联网、不上传任何信息。',
      'premium.activated': '高级版已激活',
      'premium.invalid': '激活码无效，请检查后重试',
      'common.start': '开始',
      'common.pause': '暂停',
      'common.resume': '继续',
      'common.reset': '重置',
      'common.stop': '停止',
      'common.cancel': '取消',
      'common.add': '添加',
      'common.save': '保存',
      'menu.eyebrow': '菜单',
      'menu.title': '设置与时间工具',
      'menu.aria': '设置与时间工具',
      'menu.preferences': '偏好设置',
      'menu.timezone': '时区',
      'menu.timezoneAria': '选择时区',
      'menu.language': '语言',
      'menu.languageAria': '选择界面语言',
      'menu.keepAwake': '全屏时保持屏幕常亮',
      'menu.keepAwakeHint': '使用浏览器屏幕唤醒锁；退出全屏或切换标签后自动释放。',
      'menu.keepAwakeUnsupported': '当前浏览器不支持屏幕常亮。',
      'menu.keepAwakeFailed': '无法保持屏幕常亮；请检查浏览器省电设置或重新进入全屏。',
      'menu.openAria': '打开菜单',
      'menu.openTitle': '菜单',
      'menu.closeAria': '收起菜单',
      'menu.closeTitle': '收起菜单',
      'dock.aria': '页面控制',
      'tools.stopwatch': '计时',
      'tools.countdown': '倒计时',
      'tools.alarms': '闹钟',
      'stopwatch.aria': '计时器',
      'stopwatch.footnote': '关闭菜单后，计时仍会继续。',
      'countdown.aria': '倒计时器',
      'countdown.footnote': '结束时会在本页响铃并显示全屏提醒。',
      'countdown.footnoteDnd': '免打扰已开启：倒计时仍会运行，但结束时不会响铃或弹出提醒。',
      'countdown.presetsAria': '倒计时预设',
      'countdown.durationAria': '倒计时时长',
      'countdown.hoursAria': '倒计时小时数',
      'countdown.minutesAria': '倒计时分钟数',
      'countdown.secondsAria': '倒计时秒数',
      'countdown.preset': '{minutes} 分',
      'countdown.needsTime': '请先设置倒计时时长',
      'countdown.finishedMessage': '倒计时结束',
      'unit.hours': '时',
      'unit.minutes': '分',
      'unit.seconds': '秒',
      'alarm.timeAria': '闹钟时间',
      'alarm.labelAria': '闹钟标签',
      'alarm.labelPlaceholder': '标签（可选）',
      'alarm.pickerTitle': '选择闹钟时间',
      'alarm.pickerAria': '打开时间选择器',
      'alarm.listAria': '闹钟列表',
      'alarm.emptyTitle': '还没有闹钟',
      'alarm.emptySub': '在上方添加一个每天响起的闹钟',
      'alarm.footnote': '闹钟按所选时区每天重复，请保持本页面打开。',
      'alarm.footnoteDnd': '免打扰已开启：闹钟仍按所选时区运行，但到点不会响铃或弹出提醒。',
      'alarm.defaultLabel': '闹钟',
      'alarm.daily': '每天',
      'alarm.invalid': '请选择有效的闹钟时间',
      'alarm.added': '已添加每天 {time} 的闹钟',
      'alarm.updated': '已更新每天 {time} 的闹钟',
      'alarm.switchOff': '关闭每天 {time} 的闹钟：{label}',
      'alarm.switchOn': '开启每天 {time} 的闹钟：{label}',
      'alarm.deleteAria': '删除每天 {time} 的闹钟：{label}',
      'alarm.editAria': '编辑每天 {time} 的闹钟：{label}',
      'alarm.editTitle': '编辑闹钟',
      'alarm.deleteTitle': '删除闹钟',
      'alert.alarmType': '闹钟',
      'alert.countdownType': '倒计时',
      'storage.warning': '数据无法保存：浏览器禁用了本地存储。',
      'fullscreen.enter': '进入全屏',
      'fullscreen.enterTitle': '进入全屏',
      'fullscreen.exit': '退出全屏',
      'fullscreen.exitTitle': '退出全屏',
      'fullscreen.nativeAria': '全屏已开启（F11 切换全屏）',
      'fullscreen.nativeTitle': '全屏已开启（F11 切换全屏）',
      'fullscreen.nativeHint': '已处于全屏：按 F11 切换全屏，Alt+F4 退出程序',
      'fullscreen.unsupported': '当前浏览器不支持自动全屏',
      'fullscreen.failed': '无法切换全屏',
      'theme.toDay': '切换到日间模式',
      'theme.toNight': '切换到夜间模式',
      'dnd.ariaOn': '关闭免打扰（闹钟和倒计时提醒已静音）',
      'dnd.ariaOff': '开启免打扰（静音闹钟和倒计时提醒）',
      'dnd.toastOn': '免打扰已开启：闹钟和倒计时不再响铃或弹出提醒',
      'dnd.toastOff': '免打扰已关闭：提醒已恢复'
    },
    en: {
      'app.title': 'Pime · Daily Planner',
      'app.brand': 'Pime',
      'clock.now': 'Local Time',
      'clock.aria': 'Current time in {city}',
      'clock.dayProgress': '{percent}% of day elapsed',
      'plan.eyebrow': 'Daily Plan',
      'plan.today': 'Today',
      'plan.prevDayTitle': 'Previous day',
      'plan.prevDayAria': "View the previous day's plan",
      'plan.nextDayTitle': 'Next day',
      'plan.nextDayAria': "View the next day's plan",
      'plan.dateNavAria': 'Change plan date',
      'plan.progressAria': 'Plan completion progress',
      'plan.listAria': 'Plan list',
      'plan.progress': '{done} / {total} completed',
      'plan.emptyToday': 'No plans for today',
      'plan.emptyOther': 'No plans for this day',
      'plan.emptySub': 'Add your first task below',
      'plan.inputPlaceholder': 'Add a task and press Enter…',
      'plan.add': 'Add',
      'plan.addAria': 'Add a plan item',
      'plan.footer': 'Plans are saved in this browser',
      'plan.backToToday': 'Back to today',
      'plan.aria.markDone': 'Mark “{text}” as done',
      'plan.aria.markUndone': 'Mark “{text}” as not done',
      'plan.aria.delete': 'Delete “{text}”',
      'plan.aria.deleteTitle': 'Delete',
      'import.open': 'Import plans',
      'import.openTitle': 'Import plans from Excel / Word / PDF',
      'calendar.title': 'Calendar',
      'calendar.subtitle': 'Dots mark days with plans',
      'calendar.openAria': 'Open calendar',
      'calendar.openDateAria': 'Open calendar: {date}',
      'calendar.closeAria': 'Close calendar',
      'calendar.closeTitle': 'Close calendar',
      'calendar.prevMonthAria': 'Previous month',
      'calendar.prevMonthTitle': 'Previous month',
      'calendar.nextMonthAria': 'Next month',
      'calendar.nextMonthTitle': 'Next month',
      'calendar.today': 'Today',
      'calendar.todayTitle': 'Go to today',
      'calendar.legendPlans': 'Has plans',
      'calendar.legendToday': 'Today',
      'calendar.dayAriaNone': '{date}, no plans',
      'calendar.dayAriaOne': '{date}, 1 plan',
      'calendar.dayAriaMany': '{date}, {count} plans',
      'calendar.batchDelete': 'Batch delete',
      'calendar.batchSubtitle': 'Select dates with plans to delete them',
      'calendar.batchGroup': 'Batch delete plans',
      'calendar.batchHint': 'Select dates with plans',
      'calendar.batchSelectAll': 'Select all',
      'calendar.batchClearAll': 'Deselect all',
      'calendar.batchSelectAllTitle': 'Select all dates with plans in this month',
      'calendar.batchClearAllTitle': 'Deselect all selected dates in this month',
      'calendar.batchSelected': '{days} day(s) selected, {count} plan(s)',
      'calendar.batchDeleteSelected': 'Delete selected',
      'calendar.batchConfirm': 'Delete {count} plan(s) from {days} day(s)? This cannot be undone.',
      'calendar.batchBack': 'Back',
      'calendar.batchConfirmDelete': 'Delete',
      'calendar.batchDeleted': 'Deleted {count} plan(s) from {days} day(s)',
      'calendar.batchDeleteFailed': 'Delete failed: browser storage is unavailable',
      'import.eyebrow': 'Plan import',
      'import.title': 'Import plans',
      'import.subtitle': 'Excel, Word and PDF are supported',
      'import.closeAria': 'Close import',
      'import.closeTitle': 'Close import',
      'import.localNote': 'Files are read only in this browser and are never uploaded.',
      'import.chooseFile': 'Choose file',
      'import.formats': 'Excel: .xlsx / .xls / .csv  Word: .docx  PDF: .pdf',
      'import.noFile': 'No file selected',
      'import.modeTitle': 'Import mode',
      'import.modeDates': 'Use dates from the file',
      'import.modeDatesHint': 'Items without a date go to the currently selected day.',
      'import.modeCurrent': 'Import everything to the selected day',
      'import.modeCurrentDate': 'Selected day: {date}',
      'import.previewEmpty': 'Choose a file to see the plans that can be imported.',
      'import.parsing': 'Reading file…',
      'import.summaryReady': '{count} plans ready across {days} days',
      'import.summarySkipped': '{count} duplicates or over-limit plans skipped',
      'import.summaryNoNew': 'No new plans (they may already exist)',
      'import.previewMore': 'Showing the first {shown} of {total} plans',
      'import.unsupported': 'Unsupported file type. Choose Excel (.xlsx / .xls / .csv), Word (.docx) or PDF (.pdf).',
      'import.legacyDoc': 'Legacy .doc files cannot be read directly. Save the file as .docx in Word, then import it.',
      'import.loadFailed': 'Could not load a parsing component. Make sure the vendor folder is complete.',
      'import.readFailed': 'Could not read the file. Make sure it is not damaged or password-protected.',
      'import.pdfPassword': 'This PDF is password-protected and cannot be read.',
      'import.noText': 'No importable plans were found. Check the file; scanned PDFs need OCR first.',
      'import.noTextPdf': 'No text was found in this PDF. If it is a scanned PDF, run OCR first.',
      'import.import': 'Import',
      'import.template': 'Download Excel template',
      'import.templateDone': 'Template created',
      'import.templateFailed': 'Could not create the template',
      'import.templateSheet': 'Plans',
      'import.templateDate': 'Date',
      'import.templatePlan': 'Plan',
      'import.templateStatus': 'Status',
      'import.templateExample1': 'Example: Read for 30 minutes',
      'import.templateExample2': "Example: Review today's notes",
      'import.templateExample3': 'Example: Weekly review',
      'import.templateDoneStatus': 'Done',
      'import.templateFileName': 'plan-import-template.xlsx',
      'import.guideTitle': 'Format guide',
      'import.guideExcel': 'Excel: use Date and Plan columns, one plan per row; Status is optional; all worksheets are read.',
      'import.guideDoc': 'Word / PDF: put each date on its own line as a heading and one plan per line below it, or start each line with a date.',
      'import.guideDates': 'Dates can be 2026-12-24, 2026年12月24日, or 12月24日. Dates without a year use the year of the selected day.',
      'import.guideLegacy': 'Save old .doc files as .docx first; image-only PDFs cannot be read.',
      'import.done': 'Imported {count} plans',
      'import.doneSkipped': 'Imported {count} plans, skipped {skipped} duplicates',
      'premium.limitRequired': 'Free plan allows up to 5 plans per day. Upgrade to premium for more.',
      'premium.alarmLimit': 'Free plan allows up to 3 alarms. Upgrade to premium for more.',
      'premium.title': 'Premium',
      'premium.freeHint': 'Current plan: Free (up to 5 plans/day, 3 alarms). Premium unlocks 500 plans/day and unlimited alarms.',
      'premium.proHint': 'Current plan: Premium activated. Up to 500 plans per day and unlimited alarms unlocked.',
      'premium.codeLabel': 'License code',
      'premium.codePlaceholder': 'PIME1-XXXX',
      'premium.activate': 'Activate',
      'premium.codeHint': 'Offline activation. No network requests, no data uploaded.',
      'premium.activated': 'Premium activated',
      'premium.invalid': 'Invalid license code. Please check and try again.',
      'common.start': 'Start',
      'common.pause': 'Pause',
      'common.resume': 'Resume',
      'common.reset': 'Reset',
      'common.stop': 'Stop',
      'common.cancel': 'Cancel',
      'common.add': 'Add',
      'common.save': 'Save',
      'menu.eyebrow': 'Menu',
      'menu.title': 'Settings & tools',
      'menu.aria': 'Settings and tools',
      'menu.preferences': 'Preferences',
      'menu.timezone': 'Time zone',
      'menu.timezoneAria': 'Choose time zone',
      'menu.language': 'Language',
      'menu.languageAria': 'Choose interface language',
      'menu.keepAwake': 'Keep screen awake in fullscreen',
      'menu.keepAwakeHint': 'Uses the browser screen wake lock; released when leaving fullscreen or switching tabs.',
      'menu.keepAwakeUnsupported': 'This browser does not support screen wake lock.',
      'menu.keepAwakeFailed': "Couldn't keep the screen awake. Check the browser's power-saving settings or re-enter fullscreen.",
      'menu.openAria': 'Open menu',
      'menu.openTitle': 'Menu',
      'menu.closeAria': 'Close menu',
      'menu.closeTitle': 'Close menu',
      'dock.aria': 'Page controls',
      'tools.stopwatch': 'Stopwatch',
      'tools.countdown': 'Countdown',
      'tools.alarms': 'Alarms',
      'stopwatch.aria': 'Stopwatch',
      'stopwatch.footnote': 'It keeps running when the menu is closed.',
      'countdown.aria': 'Countdown',
      'countdown.footnote': 'It rings and shows a full-screen alert when finished.',
      'countdown.footnoteDnd': 'Do not disturb is on: the countdown still runs, but finishes without ringing or opening an alert.',
      'countdown.presetsAria': 'Countdown presets',
      'countdown.durationAria': 'Countdown duration',
      'countdown.hoursAria': 'Countdown hours',
      'countdown.minutesAria': 'Countdown minutes',
      'countdown.secondsAria': 'Countdown seconds',
      'countdown.preset': '{minutes} min',
      'countdown.needsTime': 'Set a countdown duration first',
      'countdown.finishedMessage': 'Countdown finished',
      'unit.hours': 'h',
      'unit.minutes': 'm',
      'unit.seconds': 's',
      'alarm.timeAria': 'Alarm time',
      'alarm.labelAria': 'Alarm label',
      'alarm.labelPlaceholder': 'Label (optional)',
      'alarm.pickerTitle': 'Choose alarm time',
      'alarm.pickerAria': 'Open time picker',
      'alarm.listAria': 'Alarm list',
      'alarm.emptyTitle': 'No alarms yet',
      'alarm.emptySub': 'Add a daily alarm above',
      'alarm.footnote': 'Alarms repeat daily in the selected time zone while this page stays open.',
      'alarm.footnoteDnd': 'Do not disturb is on: alarms still follow the selected time zone, but will not ring or open an alert.',
      'alarm.defaultLabel': 'Alarm',
      'alarm.daily': 'Daily',
      'alarm.invalid': 'Choose a valid alarm time',
      'alarm.added': 'Daily alarm {time} added',
      'alarm.updated': 'Daily alarm {time} updated',
      'alarm.switchOff': 'Turn off daily alarm {time}: {label}',
      'alarm.switchOn': 'Turn on daily alarm {time}: {label}',
      'alarm.deleteAria': 'Delete daily alarm {time}: {label}',
      'alarm.editAria': 'Edit daily alarm {time}: {label}',
      'alarm.editTitle': 'Edit alarm',
      'alarm.deleteTitle': 'Delete alarm',
      'alert.alarmType': 'Alarm',
      'alert.countdownType': 'Countdown',
      'storage.warning': 'Data cannot be saved: browser storage is disabled.',
      'fullscreen.enter': 'Enter fullscreen',
      'fullscreen.enterTitle': 'Enter fullscreen',
      'fullscreen.exit': 'Exit fullscreen',
      'fullscreen.exitTitle': 'Exit fullscreen',
      'fullscreen.nativeAria': 'Full screen is on (F11 toggles full screen)',
      'fullscreen.nativeTitle': 'Full screen is on (F11 toggles full screen)',
      'fullscreen.nativeHint': 'Already full screen: F11 toggles full screen, Alt+F4 quits the app',
      'fullscreen.unsupported': "This browser can't enter fullscreen here",
      'fullscreen.failed': "Couldn't switch fullscreen",
      'theme.toDay': 'Switch to day mode',
      'theme.toNight': 'Switch to night mode',
      'dnd.ariaOn': 'Turn off do not disturb (alarm and countdown alerts are silent)',
      'dnd.ariaOff': 'Turn on do not disturb (silence alarm and countdown alerts)',
      'dnd.toastOn': 'Do not disturb is on. Alarms and countdowns will no longer ring or open alerts.',
      'dnd.toastOff': 'Do not disturb is off. Alerts are back on.'
    }
  };

  const FULLSCREEN_ICON = '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>';
  const FULLSCREEN_EXIT_ICON = '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>';
  const EDIT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/></svg>';
  const DELETE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  const $ = (id) => document.getElementById(id);

  const els = {
    appRoot: document.querySelector('.app'),
    clockPanel: $('clockPanel'),
    mainClock: $('mainClock'),
    topbarOffset: $('topbarOffset'),
    clockCityLabel: $('clockCityLabel'),
    clockMain: $('clockMain'),
    clockSeconds: $('clockSeconds'),
    dateText: $('dateText'),
    weekdayText: $('weekdayText'),
    dayProgressLabel: $('dayProgressLabel'),
    planPanel: $('planPanel'),
    planYearLabel: $('planYearLabel'),
    planDate: $('planDate'),
    planWeekday: $('planWeekday'),
    todayBadge: $('todayBadge'),
    prevDayBtn: $('prevDayBtn'),
    nextDayBtn: $('nextDayBtn'),
    progressLabel: $('progressLabel'),
    progressTrack: $('progressTrack'),
    progressFill: $('progressFill'),
    listRegion: $('listRegion'),
    planList: $('planList'),
    emptyState: $('emptyState'),
    emptyTitle: $('emptyTitle'),
    addForm: $('addForm'),
    planInput: $('planInput'),
    addBtn: $('addBtn'),
    todayBtn: $('todayBtn'),
    importBtn: $('importBtn'),
    menuToggleBtn: $('menuToggleBtn'),
    menuCloseBtn: $('menuCloseBtn'),
    calendarTriggerBtn: $('calendarTriggerBtn'),
    dndToggleBtn: $('dndToggleBtn'),
    sideMenu: $('sideMenu'),
    themeToggleBtn: $('themeToggleBtn'),
    fullscreenBtn: $('fullscreenBtn'),
    fullscreenIcon: $('fullscreenIcon'),
    calendarLayer: $('calendarLayer'),
    calendarModal: $('calendarModal'),
    calendarSubtitle: $('calendarSubtitle'),
    calendarToolbar: $('calendarToolbar'),
    calendarTable: $('calendarTable'),
    calendarCloseBtn: $('calendarCloseBtn'),
    calendarPrevBtn: $('calendarPrevBtn'),
    calendarNextBtn: $('calendarNextBtn'),
    calendarTodayBtn: $('calendarTodayBtn'),
    calendarMonthLabel: $('calendarMonthLabel'),
    calendarWeekdayRow: $('calendarWeekdayRow'),
    calendarBody: $('calendarBody'),
    calendarLegend: $('calendarLegend'),
    calendarBatchBar: $('calendarBatchBar'),
    calendarBatchBtn: $('calendarBatchBtn'),
    calendarBatchSummary: $('calendarBatchSummary'),
    calendarBatchSelectAllBtn: $('calendarBatchSelectAllBtn'),
    calendarBatchCancelBtn: $('calendarBatchCancelBtn'),
    calendarBatchDeleteBtn: $('calendarBatchDeleteBtn'),
    importLayer: $('importLayer'),
    importCloseBtn: $('importCloseBtn'),
    importFileInput: $('importFileInput'),
    importPickBtn: $('importPickBtn'),
    importFileName: $('importFileName'),
    importModeDates: $('importModeDates'),
    importModeCurrent: $('importModeCurrent'),
    importModeDatesLabel: $('importModeDatesLabel'),
    importModeCurrentLabel: $('importModeCurrentLabel'),
    importModeCurrentDate: $('importModeCurrentDate'),
    importStatus: $('importStatus'),
    importSummary: $('importSummary'),
    importPreview: $('importPreview'),
    importConfirmBtn: $('importConfirmBtn'),
    importCancelBtn: $('importCancelBtn'),
    importTemplateBtn: $('importTemplateBtn'),
    timezoneSelect: $('timezoneSelect'),
    langZhBtn: $('langZhBtn'),
    langEnBtn: $('langEnBtn'),
    keepAwakeSwitch: $('keepAwakeSwitch'),
    keepAwakeHint: $('keepAwakeHint'),
    premiumSection: $('premiumSection'),
    premiumStatus: $('premiumStatus'),
    premiumActivateWrap: $('premiumActivateWrap'),
    premiumCodeInput: $('premiumCodeInput'),
    premiumActivateBtn: $('premiumActivateBtn'),
    premiumCodeHint: $('premiumCodeHint'),
    stopwatchDot: $('stopwatchDot'),
    stopwatchMain: $('stopwatchMain'),
    stopwatchCs: $('stopwatchCs'),
    stopwatchToggle: $('stopwatchToggle'),
    stopwatchReset: $('stopwatchReset'),
    countdownDot: $('countdownDot'),
    countdownMain: $('countdownMain'),
    countdownToggle: $('countdownToggle'),
    countdownReset: $('countdownReset'),
    countdownHours: $('countdownHours'),
    countdownMinutes: $('countdownMinutes'),
    countdownSeconds: $('countdownSeconds'),
    countdownFootnote: $('countdownFootnote'),
    countdownPresets: Array.from(document.querySelectorAll('.preset-button')),
    durationFields: Array.from(document.querySelectorAll('.duration-field')),
    alarmDot: $('alarmDot'),
    alarmCancelBtn: $('alarmCancelBtn'),
    alarmForm: $('alarmForm'),
    alarmTimeInput: $('alarmTimeInput'),
    alarmTimePicker: $('alarmTimePicker'),
    alarmLabelInput: $('alarmLabelInput'),
    alarmAddBtn: $('alarmAddBtn'),
    alarmList: $('alarmList'),
    alarmEmpty: $('alarmEmpty'),
    alarmFootnote: $('alarmFootnote'),
    storageWarning: $('storageWarning'),
    toast: $('toast'),
    alertLayer: $('alertLayer'),
    alertTypeLabel: $('alertTypeLabel'),
    alertTime: $('alertTime'),
    alertMessage: $('alertMessage'),
    alertStop: $('alertStop')
  };

  let data = { days: {} };
  let planStorageFailed = false;
  let toolsStorageFailed = false;
  let tools = { alarms: [], countdownDurationMs: COUNTDOWN_DEFAULT_MS, settings: { ...DEFAULT_SETTINGS } };
  let settings = tools.settings;
  let todayKey = '';
  let selectedDate = '';
  let enteringId = null;
  let toastTimer = null;
  let menuOpen = false;
  let menuReturnFocus = null;
  let editingAlarmId = null;
  let activeModal = null;
  let calendarOpen = false;
  let calendarReturnFocus = null;
  let calendarViewYear = 0;
  let calendarViewMonth = 0;
  let calendarBatchMode = false;
  let calendarBatchConfirming = false;
  let calendarBatchLocked = false;
  let calendarBatchUnlockTimer = null;
  const calendarSelectedDates = new Set();
  let wakeLockSentinel = null;
  let wakeLockRequesting = false;
  let wakeLockFailed = false;
  let wakeLockFailureNotified = false;
  let importOpen = false;
  let importReturnFocus = null;
  let importEntriesRaw = [];
  let importComputed = null;
  let importMode = 'dates';
  let importParsing = false;
  let importParseToken = 0;

  const alarmRuntime = new Map();

  const stopwatch = {
    running: false,
    startAt: 0,
    elapsedMs: 0,
    timerId: 0
  };

  const countdown = {
    state: 'idle',
    durationMs: COUNTDOWN_DEFAULT_MS,
    remainingMs: COUNTDOWN_DEFAULT_MS,
    endAt: 0
  };

  let alertQueue = [];
  let activeAlert = null;
  let alertReturnFocus = null;

  let audioContext = null;
  let ringIntervalId = 0;
  let ringStopTimerId = 0;

  const zoneFormatters = new Map();
  const offsetFormatters = new Map();
  const dateFormatters = new Map();

  /* ---------- 语言与格式 ---------- */

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function normalizeTimeZone(id) {
    for (const zone of TIMEZONES) {
      if (zone.id === id) return id;
    }
    return DEFAULT_SETTINGS.timeZone;
  }

  function t(key, vars) {
    const table = I18N[settings.lang] || I18N.zh;
    let value = table[key];
    if (value === undefined) value = I18N.zh[key];
    if (value === undefined) return key;

    if (vars) {
      value = value.replace(/\{(\w+)\}/g, (match, name) => (
        Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
      ));
    }

    return value;
  }

  function applyStaticTranslations() {
    for (const element of document.querySelectorAll('[data-i18n]')) {
      const key = element.getAttribute('data-i18n');
      if (key) element.textContent = t(key);
    }

    for (const element of document.querySelectorAll('[data-i18n-aria-label]')) {
      const key = element.getAttribute('data-i18n-aria-label');
      if (key) element.setAttribute('aria-label', t(key));
    }

    for (const element of document.querySelectorAll('[data-i18n-title]')) {
      const key = element.getAttribute('data-i18n-title');
      if (key) element.setAttribute('title', t(key));
    }

    for (const element of document.querySelectorAll('[data-i18n-placeholder]')) {
      const key = element.getAttribute('data-i18n-placeholder');
      if (key) element.setAttribute('placeholder', t(key));
    }
  }

  function weekdayName(index) {
    const names = WEEKDAYS[settings.lang] || WEEKDAYS.zh;
    return names[index] || '';
  }

  function formatCalendarDate(style, year, month, day) {
    const lang = settings.lang === 'en' ? 'en' : 'zh';
    const key = `${style}:${lang}`;
    let formatter = dateFormatters.get(key);

    if (!formatter) {
      const options = style === 'full'
        ? { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }
        : { timeZone: 'UTC', month: 'long', day: 'numeric' };
      formatter = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'zh-CN', options);
      dateFormatters.set(key, formatter);
    }

    return formatter.format(new Date(Date.UTC(year, month - 1, day)));
  }

  function formatFullDate(info) {
    return formatCalendarDate('full', info.year, info.month, info.day);
  }

  function formatPlanDate(year, month, day) {
    return formatCalendarDate('plan', year, month, day);
  }

  function formatPlanYear(year) {
    return settings.lang === 'zh' ? `${year}年` : String(year);
  }

  function formatYearMonth(year, month) {
    if (settings.lang === 'zh') return `${year}年${month}月`;
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'long'
    }).format(new Date(Date.UTC(year, month - 1, 1)));
  }

  function getCityName(timeZone = settings.timeZone) {
    const zone = TIMEZONES.find((item) => item.id === timeZone) || TIMEZONES[0];
    return settings.lang === 'en' ? zone.en : zone.zh;
  }

  /* ---------- 时区与日期 ---------- */

  function parseDateKey(key) {
    const [year, month, day] = key.split('-').map(Number);
    return {
      year,
      month,
      day,
      weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay()
    };
  }

  function shiftDateKey(key, delta) {
    const { year, month, day } = parseDateKey(key);
    const date = new Date(Date.UTC(year, month - 1, day + delta));
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  }

  function makeDateKey(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return '';
    if (year < 1900 || year > 2999 || month < 1 || month > 12 || day < 1 || day > 31) return '';
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';
    return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
  }

  function isValidDateKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    const { year, month, day } = parseDateKey(key);
    return makeDateKey(year, month, day) === key;
  }

  function getZoneFormatter(timeZone) {
    let formatter = zoneFormatters.get(timeZone);

    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
        timeZoneName: 'shortOffset'
      });
      zoneFormatters.set(timeZone, formatter);
    }

    return formatter;
  }

  function formatOffsetLabel(offsetMinutes) {
    const sign = offsetMinutes < 0 ? '-' : '+';
    const absolute = Math.abs(offsetMinutes);
    const hours = Math.floor(absolute / 60);
    const remainder = absolute % 60;
    return `UTC${sign}${hours}${remainder ? `:${pad(remainder)}` : ''}`;
  }

  function parseOffsetZoneName(zoneName) {
    const source = String(zoneName || '').replace(/\u2212/g, '-').trim();
    const match = /^(?:GMT|UTC)([+-])(\d{1,2})(?::(\d{2}))?/i.exec(source);

    if (!match) {
      return { offsetMinutes: 0, offsetLabel: 'UTC+0' };
    }

    const sign = match[1] === '-' ? -1 : 1;
    const offsetMinutes = sign * (Number(match[2]) * 60 + Number(match[3] || 0));
    return { offsetMinutes, offsetLabel: formatOffsetLabel(offsetMinutes) };
  }

  function getZonedNow(timeZone = settings.timeZone, at = Date.now()) {
    const parts = getZoneFormatter(timeZone).formatToParts(new Date(at));
    const values = {};

    for (const part of parts) {
      if (part.type !== 'literal') values[part.type] = part.value;
    }

    const year = Number(values.year);
    const month = Number(values.month);
    const day = Number(values.day);
    const hour = Number(values.hour) % 24;
    const minute = Number(values.minute);
    const second = Number(values.second);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    const offset = parseOffsetZoneName(values.timeZoneName);

    return {
      year,
      month,
      day,
      weekday: calendarDate.getUTCDay(),
      hour,
      minute,
      second,
      dateKey: `${year}-${pad(month)}-${pad(day)}`,
      offsetMinutes: offset.offsetMinutes,
      offsetLabel: offset.offsetLabel
    };
  }

  function getOffsetLabelAt(timeZone, at = Date.now()) {
    let formatter = offsetFormatters.get(timeZone);

    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        timeZoneName: 'shortOffset'
      });
      offsetFormatters.set(timeZone, formatter);
    }

    const parts = formatter.formatToParts(new Date(at));
    const zonePart = parts.find((part) => part.type === 'timeZoneName');
    return parseOffsetZoneName(zonePart ? zonePart.value : '').offsetLabel;
  }

  function getOffsetMinutesAt(timeZone, at) {
    return getZonedNow(timeZone, at).offsetMinutes;
  }

  function zonedWallTimeToEpoch(timeZone, year, month, day, hour, minute) {
    const utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
    const firstOffset = getOffsetMinutesAt(timeZone, utcGuess);
    let candidate = utcGuess - firstOffset * 60000;
    const secondOffset = getOffsetMinutesAt(timeZone, candidate);

    if (secondOffset !== firstOffset) {
      candidate = utcGuess - secondOffset * 60000;
    }

    return candidate;
  }

  function nextAlarmEpoch(time, nowMs = Date.now()) {
    const [hour, minute] = time.split(':').map(Number);
    const zonedNow = getZonedNow(settings.timeZone, nowMs);
    let year = zonedNow.year;
    let month = zonedNow.month;
    let day = zonedNow.day;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const candidate = zonedWallTimeToEpoch(settings.timeZone, year, month, day, hour, minute);
      if (candidate > nowMs) return candidate;

      const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
      year = nextDate.getUTCFullYear();
      month = nextDate.getUTCMonth() + 1;
      day = nextDate.getUTCDate();
    }

    return nowMs + DAY_MS;
  }

  function defaultAlarmTime(now = getZonedNow()) {
    const nextHour = (Math.floor((now.hour * 60 + now.minute) / 60) + 1) * 60;
    const minutes = nextHour % (24 * 60);
    return `${pad(Math.floor(minutes / 60))}:00`;
  }

  /* ---------- 本地存储 ---------- */

  function updateStorageWarning() {
    els.storageWarning.hidden = !(planStorageFailed || toolsStorageFailed);
  }

  function makeId(prefix = 'p') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function readStore() {
    let days = {};
    planStorageFailed = false;

    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const source = parsed && parsed.days && typeof parsed.days === 'object' ? parsed.days : {};

        for (const [key, items] of Object.entries(source)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Array.isArray(items)) continue;

          const cleanItems = items
            .filter((item) => item && typeof item.text === 'string' && item.text.trim())
            .slice(0, MAX_PLANS_PER_DAY)
            .map((item) => ({
              id: typeof item.id === 'string' && item.id ? item.id : makeId(),
              text: item.text.slice(0, MAX_TEXT),
              done: Boolean(item.done),
              createdAt: Number(item.createdAt) || Date.now()
            }));

          if (cleanItems.length) days[key] = cleanItems;
        }
      }
    } catch (error) {
      planStorageFailed = true;
      days = {};
    }

    updateStorageWarning();
    return { days };
  }

  function saveStore() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, days: data.days }));
      planStorageFailed = false;
      updateStorageWarning();
      return true;
    } catch (error) {
      planStorageFailed = true;
      updateStorageWarning();
      return false;
    }
  }

  function readTools() {
    let alarms = [];
    let countdownDurationMs = COUNTDOWN_DEFAULT_MS;
    let loadedSettings = { ...DEFAULT_SETTINGS };
    toolsStorageFailed = false;

    try {
      const raw = window.localStorage.getItem(TOOLS_KEY);

      if (raw) {
        const parsed = JSON.parse(raw);
        const source = parsed && Array.isArray(parsed.alarms) ? parsed.alarms : [];

        alarms = source
          .map((alarm) => {
            if (!alarm) return null;
            const time = normalizeAlarmTime(alarm.time);
            if (!time) return null;

            return {
              id: typeof alarm.id === 'string' && alarm.id ? alarm.id : makeId('alarm'),
              time,
              label: typeof alarm.label === 'string' ? alarm.label.trim().slice(0, MAX_ALARM_LABEL) : '',
              enabled: alarm.enabled !== false
            };
          })
          .filter(Boolean)
          .slice(0, 50);

        if (parsed
          && Number.isFinite(parsed.countdownDurationMs)
          && parsed.countdownDurationMs >= 1000
          && parsed.countdownDurationMs <= (99 * 3600 + 59 * 60 + 59) * 1000) {
          countdownDurationMs = Math.floor(parsed.countdownDurationMs);
        }

        if (parsed && parsed.settings && typeof parsed.settings === 'object') {
          loadedSettings = {
            timeZone: normalizeTimeZone(parsed.settings.timeZone),
            lang: parsed.settings.lang === 'en' ? 'en' : 'zh',
            theme: parsed.settings.theme === 'light' ? 'light' : 'dark',
            dnd: parsed.settings.dnd === true,
            keepAwake: parsed.settings.keepAwake !== false
          };
        }
      }
    } catch (error) {
      toolsStorageFailed = true;
      alarms = [];
      countdownDurationMs = COUNTDOWN_DEFAULT_MS;
      loadedSettings = { ...DEFAULT_SETTINGS };
    }

    updateStorageWarning();
    return { alarms, countdownDurationMs, settings: loadedSettings };
  }

  function saveTools() {
    try {
      window.localStorage.setItem(TOOLS_KEY, JSON.stringify({
        version: 1,
        alarms: tools.alarms,
        countdownDurationMs: tools.countdownDurationMs,
        settings: {
          timeZone: settings.timeZone,
          lang: settings.lang,
          theme: settings.theme,
          dnd: settings.dnd === true,
          keepAwake: settings.keepAwake !== false
        }
      }));
      toolsStorageFailed = false;
      updateStorageWarning();
      return true;
    } catch (error) {
      toolsStorageFailed = true;
      updateStorageWarning();
      return false;
    }
  }

  function normalizeAlarmTime(value) {
    if (typeof value !== 'string') return '';
    const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value.trim());
    if (!match) return '';

    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return '';
    return `${pad(hour)}:${pad(minute)}`;
  }

  /* ---------- 计划 ---------- */

  function getPlans(dateKey) {
    return data.days[dateKey] || [];
  }

  function storePlans(dateKey, plans) {
    if (plans.length) data.days[dateKey] = plans;
    else delete data.days[dateKey];
  }

  function renderClock(now) {
    const city = getCityName(settings.timeZone);

    els.clockMain.textContent = `${pad(now.hour)}:${pad(now.minute)}`;
    els.clockSeconds.textContent = pad(now.second);
    els.dateText.textContent = formatFullDate(now);
    els.weekdayText.textContent = weekdayName(now.weekday);

    const secondsOfDay = now.hour * 3600 + now.minute * 60 + now.second;
    const percent = Math.min(99, Math.floor((secondsOfDay / 86400) * 100));
    els.dayProgressLabel.textContent = t('clock.dayProgress', { percent });
    els.topbarOffset.textContent = now.offsetLabel;
    els.clockCityLabel.textContent = city;

    const aria = t('clock.aria', { city });
    els.clockPanel.setAttribute('aria-label', aria);
    els.mainClock.setAttribute('aria-label', aria);
  }

  function renderPlanner() {
    renderPlanHeader();

    const plans = getPlans(selectedDate);
    const fragment = document.createDocumentFragment();
    const newId = enteringId;

    for (const plan of plans) {
      const item = document.createElement('li');
      item.className = `plan-item${plan.done ? ' done' : ''}${plan.id === newId ? ' is-new' : ''}`;
      item.dataset.id = plan.id;
      item.setAttribute('role', 'listitem');

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'plan-check';
      checkbox.checked = plan.done;
      checkbox.setAttribute('aria-label', t(plan.done ? 'plan.aria.markUndone' : 'plan.aria.markDone', { text: plan.text }));
      checkbox.addEventListener('change', () => togglePlan(plan.id, checkbox.checked));

      const text = document.createElement('span');
      text.className = 'plan-text';
      text.textContent = plan.text;

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'delete-button';
      deleteButton.title = t('plan.aria.deleteTitle');
      deleteButton.setAttribute('aria-label', t('plan.aria.delete', { text: plan.text }));
      deleteButton.innerHTML = DELETE_ICON;
      deleteButton.addEventListener('click', (event) => {
        deletePlan(plan.id, event.detail === 0);
      });

      item.append(checkbox, text, deleteButton);
      fragment.append(item);
    }

    els.planList.replaceChildren(fragment);
    els.emptyState.hidden = plans.length > 0;
    els.planList.hidden = plans.length === 0;
    updateProgress(plans);

    if (newId) {
      enteringId = null;
      const newItem = els.planList.querySelector('.plan-item.is-new');
      if (newItem) {
        newItem.addEventListener('animationend', () => newItem.classList.remove('is-new'), { once: true });
      }
    }

    if (calendarOpen) renderCalendar();
  }

  function renderPlanHeader() {
    const info = parseDateKey(selectedDate);
    const isToday = selectedDate === todayKey;

    els.planYearLabel.textContent = formatPlanYear(info.year);
    els.planDate.textContent = formatPlanDate(info.year, info.month, info.day);
    els.planWeekday.textContent = weekdayName(info.weekday);
    els.todayBadge.hidden = !isToday;
    els.todayBtn.hidden = isToday;
    els.emptyTitle.textContent = t(isToday ? 'plan.emptyToday' : 'plan.emptyOther');
    updateCalendarTrigger();
  }

  function updateProgress(plans) {
    const total = plans.length;
    const done = plans.filter((plan) => plan.done).length;
    const percent = total ? Math.round((done / total) * 100) : 0;

    els.progressLabel.textContent = t('plan.progress', { done, total });
    els.progressLabel.classList.toggle('is-complete', total > 0 && done === total);
    els.progressFill.style.width = `${percent}%`;
    els.progressTrack.setAttribute('aria-valuemax', String(Math.max(total, 1)));
    els.progressTrack.setAttribute('aria-valuenow', String(done));
  }

  function updateAddButton() {
    const planLimit = isPremium() ? MAX_PLANS_PER_DAY : FREE_MAX_PLANS_PER_DAY;
    const atLimit = getPlans(selectedDate).length >= planLimit;
    els.addBtn.disabled = els.planInput.value.trim().length === 0 || atLimit;
  }

  function addPlan() {
    const text = els.planInput.value.trim().slice(0, MAX_TEXT);
    if (!text) {
      els.planInput.focus();
      return;
    }

    const plans = getPlans(selectedDate).slice();
    const planLimit = isPremium() ? MAX_PLANS_PER_DAY : FREE_MAX_PLANS_PER_DAY;
    if (plans.length >= planLimit) {
      showToast(t('premium.limitRequired'));
      return;
    }

    const plan = {
      id: makeId(),
      text,
      done: false,
      createdAt: Date.now()
    };

    plans.push(plan);
    storePlans(selectedDate, plans);
    saveStore();

    enteringId = plan.id;
    els.planInput.value = '';
    updateAddButton();
    renderPlanner();
    els.planInput.focus({ preventScroll: true });

    requestAnimationFrame(() => {
      const lastItem = els.planList.lastElementChild;
      if (lastItem) lastItem.scrollIntoView({ block: 'nearest' });
    });
  }

  function togglePlan(id, done) {
    const plans = getPlans(selectedDate).slice();
    const plan = plans.find((item) => item.id === id);
    if (!plan) return;

    plan.done = done;
    storePlans(selectedDate, plans);
    saveStore();

    const item = Array.from(els.planList.children).find((child) => child.dataset.id === id);
    if (item) {
      item.classList.toggle('done', done);
      const checkbox = item.querySelector('.plan-check');
      if (checkbox) {
        checkbox.setAttribute('aria-label', t(done ? 'plan.aria.markUndone' : 'plan.aria.markDone', { text: plan.text }));
      }
    }

    updateProgress(plans);
  }

  function deletePlan(id, viaKeyboard) {
    const plans = getPlans(selectedDate).filter((plan) => plan.id !== id);
    storePlans(selectedDate, plans);
    saveStore();
    renderPlanner();

    if (viaKeyboard) els.planInput.focus({ preventScroll: true });
  }

  function goToDate(dateKey) {
    if (!dateKey) return;
    selectedDate = dateKey;
    enteringId = null;
    renderPlanner();
    els.listRegion.scrollTop = 0;
  }

  function changeDate(delta) {
    goToDate(shiftDateKey(selectedDate, delta));
  }

  function goToToday() {
    goToDate(todayKey);
  }

  function checkDateRollover(now) {
    if (now.dateKey === todayKey) return;

    const wasViewingToday = selectedDate === todayKey;
    todayKey = now.dateKey;

    if (wasViewingToday) selectedDate = todayKey;
    renderPlanner();
    els.listRegion.scrollTop = 0;

    if (importOpen) {
      syncImportModeUi();
      if (!importParsing && importEntriesRaw.length) renderImportPreview();
    }
  }

  /* ---------- 日历 ---------- */

  function calendarWeekdayLabel(index) {
    const names = CALENDAR_WEEKDAYS[settings.lang] || CALENDAR_WEEKDAYS.zh;
    return names[index] || '';
  }

  function calendarDayAriaLabel(year, month, day, count) {
    const date = formatFullDate({ year, month, day });
    if (!count) return t('calendar.dayAriaNone', { date });
    if (count === 1) return t('calendar.dayAriaOne', { date });
    return t('calendar.dayAriaMany', { date, count });
  }

  function renderCalendarWeekdays() {
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 7; index += 1) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = calendarWeekdayLabel(index);
      fragment.append(th);
    }

    els.calendarWeekdayRow.replaceChildren(fragment);
  }

  function clearCalendarBatchUnlockTimer() {
    if (!calendarBatchUnlockTimer) return;
    window.clearTimeout(calendarBatchUnlockTimer);
    calendarBatchUnlockTimer = null;
  }

  function setCalendarBatchGridInert(inert) {
    if (els.calendarToolbar) els.calendarToolbar.inert = Boolean(inert);
    if (els.calendarTable) els.calendarTable.inert = Boolean(inert);
  }

  function getCalendarBatchStats() {
    let days = 0;
    let plans = 0;

    for (const dateKey of calendarSelectedDates) {
      const count = getPlans(dateKey).length;
      if (!count) continue;
      days += 1;
      plans += count;
    }

    return { days, plans };
  }

  function getCalendarBatchMonthStats() {
    const prefix = `${calendarViewYear}-${pad(calendarViewMonth)}-`;
    let total = 0;
    let selected = 0;

    for (const dateKey of Object.keys(data.days)) {
      if (!dateKey.startsWith(prefix) || !getPlans(dateKey).length) continue;
      total += 1;
      if (calendarSelectedDates.has(dateKey)) selected += 1;
    }

    return { total, selected, allSelected: total > 0 && selected === total };
  }

  function updateCalendarBatchUi() {
    if (!els.calendarModal) return;

    els.calendarSubtitle.textContent = t(calendarBatchMode ? 'calendar.batchSubtitle' : 'calendar.subtitle');

    if (!calendarBatchMode) {
      els.calendarModal.classList.remove('is-batch', 'is-confirming');
      els.calendarLegend.hidden = false;
      els.calendarBatchBtn.hidden = false;
      els.calendarBatchBar.hidden = true;
      setCalendarBatchGridInert(false);
      return;
    }

    const stats = getCalendarBatchStats();
    if (calendarBatchConfirming && stats.days === 0) {
      calendarBatchConfirming = false;
      calendarBatchLocked = false;
      clearCalendarBatchUnlockTimer();
    }

    els.calendarModal.classList.add('is-batch');
    els.calendarModal.classList.toggle('is-confirming', calendarBatchConfirming);
    els.calendarLegend.hidden = true;
    els.calendarBatchBtn.hidden = true;
    els.calendarBatchBar.hidden = false;
    setCalendarBatchGridInert(calendarBatchConfirming);

    if (calendarBatchConfirming) {
      els.calendarBatchSelectAllBtn.hidden = true;
      els.calendarBatchSummary.textContent = t('calendar.batchConfirm', { days: stats.days, count: stats.plans });
      els.calendarBatchCancelBtn.textContent = t('calendar.batchBack');
      els.calendarBatchDeleteBtn.textContent = t('calendar.batchConfirmDelete');
      els.calendarBatchDeleteBtn.disabled = calendarBatchLocked || stats.days === 0;
    } else {
      const monthStats = getCalendarBatchMonthStats();
      els.calendarBatchSelectAllBtn.hidden = false;
      els.calendarBatchSelectAllBtn.disabled = monthStats.total === 0;
      els.calendarBatchSelectAllBtn.textContent = t(monthStats.allSelected ? 'calendar.batchClearAll' : 'calendar.batchSelectAll');
      const selectAllLabel = t(monthStats.allSelected ? 'calendar.batchClearAllTitle' : 'calendar.batchSelectAllTitle');
      els.calendarBatchSelectAllBtn.title = selectAllLabel;
      els.calendarBatchSelectAllBtn.setAttribute('aria-label', selectAllLabel);
      els.calendarBatchSummary.textContent = stats.days
        ? t('calendar.batchSelected', { days: stats.days, count: stats.plans })
        : t('calendar.batchHint');
      els.calendarBatchCancelBtn.textContent = t('common.cancel');
      els.calendarBatchDeleteBtn.textContent = t('calendar.batchDeleteSelected');
      els.calendarBatchDeleteBtn.disabled = stats.days === 0;
    }
  }

  function resetCalendarBatchState() {
    calendarBatchMode = false;
    calendarBatchConfirming = false;
    calendarBatchLocked = false;
    calendarSelectedDates.clear();
    clearCalendarBatchUnlockTimer();
    setCalendarBatchGridInert(false);

    if (els.calendarModal) {
      els.calendarModal.classList.remove('is-batch', 'is-confirming');
    }
  }

  function focusFirstCalendarBatchDay() {
    const candidates = Array.from(els.calendarBody.querySelectorAll('.calendar-day.has-plans'));
    const target = candidates.find((button) => button.dataset.date === selectedDate)
      || candidates[0]
      || els.calendarBatchCancelBtn;
    if (target) target.focus({ preventScroll: true });
  }

  function enterCalendarBatchMode() {
    if (!calendarOpen || calendarBatchMode) return;

    calendarBatchMode = true;
    calendarBatchConfirming = false;
    calendarBatchLocked = false;
    calendarSelectedDates.clear();
    clearCalendarBatchUnlockTimer();
    renderCalendar();
    focusFirstCalendarBatchDay();
  }

  function exitCalendarBatchMode() {
    if (!calendarBatchMode) return;

    resetCalendarBatchState();
    renderCalendar();
    if (els.calendarBatchBtn) els.calendarBatchBtn.focus({ preventScroll: true });
  }

  function enterCalendarBatchConfirm() {
    if (!calendarBatchMode || calendarBatchConfirming) return;
    const stats = getCalendarBatchStats();
    if (stats.days === 0) return;

    calendarBatchConfirming = true;
    calendarBatchLocked = true;
    clearCalendarBatchUnlockTimer();
    calendarBatchUnlockTimer = window.setTimeout(() => {
      calendarBatchUnlockTimer = null;
      calendarBatchLocked = false;
      if (calendarBatchMode && calendarBatchConfirming) updateCalendarBatchUi();
    }, 350);

    updateCalendarBatchUi();
    els.calendarBatchCancelBtn.focus({ preventScroll: true });
  }

  function cancelCalendarBatchConfirm() {
    if (!calendarBatchConfirming) return;

    calendarBatchConfirming = false;
    calendarBatchLocked = false;
    clearCalendarBatchUnlockTimer();
    updateCalendarBatchUi();
    els.calendarBatchDeleteBtn.focus({ preventScroll: true });
  }

  function toggleCalendarBatchDate(dateKey) {
    if (!calendarBatchMode || calendarBatchConfirming) return;
    if (!getPlans(dateKey).length) return;

    if (calendarSelectedDates.has(dateKey)) calendarSelectedDates.delete(dateKey);
    else calendarSelectedDates.add(dateKey);

    const button = els.calendarBody.querySelector(`.calendar-day[data-date="${dateKey}"]`);
    if (button) {
      const selected = calendarSelectedDates.has(dateKey);
      button.classList.toggle('is-batch-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }

    updateCalendarBatchUi();
  }

  function toggleCalendarBatchMonthSelection() {
    if (!calendarBatchMode || calendarBatchConfirming) return;

    const prefix = `${calendarViewYear}-${pad(calendarViewMonth)}-`;
    const planDates = Object.keys(data.days).filter((dateKey) => (
      dateKey.startsWith(prefix) && getPlans(dateKey).length
    ));
    if (!planDates.length) return;

    const allSelected = planDates.every((dateKey) => calendarSelectedDates.has(dateKey));
    for (const dateKey of planDates) {
      if (allSelected) calendarSelectedDates.delete(dateKey);
      else calendarSelectedDates.add(dateKey);
    }

    renderCalendar();
    els.calendarBatchSelectAllBtn.focus({ preventScroll: true });
  }

  function handleCalendarBatchCancel() {
    if (calendarBatchConfirming) cancelCalendarBatchConfirm();
    else exitCalendarBatchMode();
  }

  function handleCalendarBatchDelete() {
    if (calendarBatchLocked) return;
    if (calendarBatchConfirming) deleteSelectedCalendarDays();
    else enterCalendarBatchConfirm();
  }

  function deleteSelectedCalendarDays() {
    if (!calendarBatchMode || !calendarBatchConfirming || calendarBatchLocked) return;

    const backups = [];
    let days = 0;
    let plans = 0;

    for (const dateKey of Array.from(calendarSelectedDates)) {
      const dayPlans = getPlans(dateKey);
      if (!dayPlans.length) continue;
      backups.push([dateKey, dayPlans.slice()]);
      days += 1;
      plans += dayPlans.length;
      delete data.days[dateKey];
    }

    if (days === 0) {
      cancelCalendarBatchConfirm();
      return;
    }

    if (!saveStore()) {
      for (const [dateKey, backup] of backups) data.days[dateKey] = backup;
      showToast(t('calendar.batchDeleteFailed'));
      return;
    }

    resetCalendarBatchState();
    renderPlanner();
    if (els.calendarBatchBtn) els.calendarBatchBtn.focus({ preventScroll: true });
    showToast(t('calendar.batchDeleted', { days, count: plans }));
  }

  function handleCalendarTodayClick() {
    if (!calendarBatchMode) {
      selectCalendarDate(todayKey);
      return;
    }

    const info = parseDateKey(todayKey);
    calendarViewYear = info.year;
    calendarViewMonth = info.month;
    renderCalendar();
    focusCalendarDate(todayKey);
  }

  function renderCalendar() {
    if (!calendarViewYear || !calendarViewMonth) return;

    if (calendarBatchMode) {
      for (const dateKey of Array.from(calendarSelectedDates)) {
        if (!getPlans(dateKey).length) calendarSelectedDates.delete(dateKey);
      }
      if (calendarBatchConfirming && getCalendarBatchStats().days === 0) {
        calendarBatchConfirming = false;
        calendarBatchLocked = false;
        clearCalendarBatchUnlockTimer();
      }
    }

    renderCalendarWeekdays();
    els.calendarMonthLabel.textContent = formatYearMonth(calendarViewYear, calendarViewMonth);

    const firstWeekday = new Date(Date.UTC(calendarViewYear, calendarViewMonth - 1, 1)).getUTCDay();
    const gridStart = Date.UTC(calendarViewYear, calendarViewMonth - 1, 1 - firstWeekday);
    const bodyFragment = document.createDocumentFragment();

    for (let week = 0; week < 6; week += 1) {
      const row = document.createElement('tr');

      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        const offset = week * 7 + dayIndex;
        const date = new Date(gridStart + offset * DAY_MS);
        const year = date.getUTCFullYear();
        const month = date.getUTCMonth() + 1;
        const day = date.getUTCDate();
        const dateKey = `${year}-${pad(month)}-${pad(day)}`;
        const count = getPlans(dateKey).length;
        const outside = year !== calendarViewYear || month !== calendarViewMonth;
        const today = dateKey === todayKey;
        const selected = !calendarBatchMode && dateKey === selectedDate;
        const batchSelected = calendarBatchMode && count > 0 && calendarSelectedDates.has(dateKey);
        const batchDisabled = calendarBatchMode && count === 0;

        const cell = document.createElement('td');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `calendar-day${outside ? ' is-outside' : ''}${today ? ' is-today' : ''}${selected ? ' is-selected' : ''}${count ? ' has-plans' : ''}${batchSelected ? ' is-batch-selected' : ''}${batchDisabled ? ' is-batch-disabled' : ''}`;
        button.dataset.date = dateKey;
        if (today) button.setAttribute('aria-current', 'date');
        if (calendarBatchMode) {
          if (count > 0) button.setAttribute('aria-pressed', String(batchSelected));
          else button.setAttribute('aria-disabled', 'true');
        }
        button.setAttribute('aria-label', calendarDayAriaLabel(year, month, day, count));
        button.title = button.getAttribute('aria-label');
        button.addEventListener('click', () => {
          if (calendarBatchMode) toggleCalendarBatchDate(dateKey);
          else selectCalendarDate(dateKey);
        });

        const number = document.createElement('span');
        number.className = 'calendar-day-number';
        number.textContent = String(day);
        number.setAttribute('aria-hidden', 'true');

        const dot = document.createElement('span');
        dot.className = 'calendar-plan-dot';
        dot.setAttribute('aria-hidden', 'true');

        button.append(number, dot);
        cell.append(button);
        row.append(cell);
      }

      bodyFragment.append(row);
    }

    els.calendarBody.replaceChildren(bodyFragment);
    updateCalendarBatchUi();
  }

  function updateCalendarTrigger() {
    if (!els.calendarTriggerBtn) return;
    const date = formatFullDate(parseDateKey(selectedDate));
    els.calendarTriggerBtn.setAttribute('aria-label', t('calendar.openDateAria', { date }));
    els.calendarTriggerBtn.title = t('calendar.openAria');
    els.calendarTriggerBtn.setAttribute('aria-expanded', String(calendarOpen));
  }

  function openCalendar() {
    if (calendarOpen || activeModal === 'import' || activeAlert) return;
    if (menuOpen) closeMenu();

    const info = parseDateKey(selectedDate);
    calendarViewYear = info.year;
    calendarViewMonth = info.month;
    calendarReturnFocus = els.calendarTriggerBtn;
    calendarOpen = true;
    activeModal = 'calendar';
    resetCalendarBatchState();

    renderCalendar();
    els.calendarLayer.hidden = false;
    els.appRoot.inert = true;
    document.body.classList.add('modal-open');
    updateCalendarTrigger();

    window.requestAnimationFrame(() => {
      if (!calendarOpen) return;
      const selected = els.calendarBody.querySelector('.calendar-day.is-selected');
      const target = selected || els.calendarCloseBtn;
      if (target) target.focus({ preventScroll: true });
    });
  }

  function closeCalendar(restoreFocus = true) {
    if (!calendarOpen) return;

    calendarOpen = false;
    if (activeModal === 'calendar') activeModal = null;
    resetCalendarBatchState();
    els.calendarLayer.hidden = true;
    els.appRoot.inert = false;
    document.body.classList.remove('modal-open');
    updateCalendarTrigger();

    const focusTarget = calendarReturnFocus && document.contains(calendarReturnFocus)
      ? calendarReturnFocus
      : els.calendarTriggerBtn;
    calendarReturnFocus = null;
    if (restoreFocus && focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function shiftCalendarMonth(delta) {
    const date = new Date(Date.UTC(calendarViewYear, calendarViewMonth - 1 + delta, 1));
    calendarViewYear = date.getUTCFullYear();
    calendarViewMonth = date.getUTCMonth() + 1;
    renderCalendar();
  }

  function selectCalendarDate(dateKey) {
    if (!dateKey) return;
    goToDate(dateKey);
    closeCalendar();
  }

  function focusCalendarDate(dateKey) {
    const target = Array.from(els.calendarBody.querySelectorAll('.calendar-day'))
      .find((button) => button.dataset.date === dateKey);
    if (target) target.focus({ preventScroll: true });
  }

  function handleCalendarGridKeydown(event) {
    if (activeModal !== 'calendar') return;

    let delta = 0;
    if (event.key === 'ArrowLeft') delta = -1;
    else if (event.key === 'ArrowRight') delta = 1;
    else if (event.key === 'ArrowUp') delta = -7;
    else if (event.key === 'ArrowDown') delta = 7;
    if (!delta) return;

    const button = event.target.closest('.calendar-day');
    if (!button) return;

    event.preventDefault();
    const nextKey = shiftDateKey(button.dataset.date, delta);
    const info = parseDateKey(nextKey);

    if (info.year !== calendarViewYear || info.month !== calendarViewMonth) {
      calendarViewYear = info.year;
      calendarViewMonth = info.month;
      renderCalendar();
    }

    focusCalendarDate(nextKey);
  }

  /* ---------- 计划导入 ---------- */

  const IMPORT_VENDOR_SCRIPTS = {
    xlsx: 'vendor/xlsx.full.min.js',
    mammoth: 'vendor/mammoth.browser.min.js',
    pdf: 'vendor/pdf.min.js',
    pdfWorker: 'vendor/pdf.worker.min.js'
  };

  const IMPORT_MONTHS = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
    may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
    sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11,
    dec: 12, december: 12
  };

  const EN_MONTH_PATTERN = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
  const EN_WEEKDAY_PATTERN = 'mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?';
  const CN_WEEKDAY_PATTERN = '(?:星期|周)\\s*[日天一二三四五六]';

  const PAREN_WEEKDAY_RE = new RegExp('^\\s*[（(]\\s*(?:(?:' + CN_WEEKDAY_PATTERN + ')|(?:' + EN_WEEKDAY_PATTERN + '))\\s*[)）]', 'i');
  const CN_WEEKDAY_RE = new RegExp('^\\s*' + CN_WEEKDAY_PATTERN);
  const EN_WEEKDAY_RE = new RegExp('^\\s*(?:' + EN_WEEKDAY_PATTERN + ')\\b', 'i');

  const IMPORT_DATE_LABEL_RE = /^(?:计划日期|日期|date)(?:\s*:\s*|\s+)/i;
  const IMPORT_FULL_DATE_RE = /^(\d{4})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})\s*[日号]?(?!\d)/;
  const IMPORT_CN_DATE_RE = /^(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?(?!\d)/;
  const IMPORT_EN_MD_RE = new RegExp('^(' + EN_MONTH_PATTERN + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?(?!\\d)', 'i');
  const IMPORT_EN_DM_RE = new RegExp('^(\\d{1,2})(?:st|nd|rd|th)?\\s+(' + EN_MONTH_PATTERN + ')\\.?(?:,?\\s*(\\d{4}))?(?!\\d)', 'i');
  const IMPORT_SLASH_DATE_RE = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?!\d)/;
  const IMPORT_DAY_ONLY_RE = /^(\d{1,2})\s*[日号](?!\d)/;
  const IMPORT_MONTH_HEADING_RE = /^(\d{4})\s*年\s*(\d{1,2})\s*月\s*份?\s*(?:计划表|计划|安排|日程)?\s*:?$/;
  const IMPORT_EN_MONTH_HEADING_RE = new RegExp('^(' + EN_MONTH_PATTERN + ')\\.?\\s+(\\d{4})(?:\\s+(?:plan|schedule|planner))?\\s*:?$', 'i');
  const IMPORT_YEAR_MONTH_RE = /^(\d{4})\s*[-/.]\s*(\d{1,2})\s*:?$/;

  const IMPORT_DATE_HEADERS = new Set([
    '日期', '计划日期', '日期时间', 'date', 'plandate', 'plannedate', 'datetime'
  ]);
  const IMPORT_TASK_HEADERS = new Set([
    '计划', '计划内容', '任务', '待办', '待办事项', '事项', '内容', '安排', '活动',
    'plan', 'plans', 'task', 'tasks', 'todo', 'todolist', 'item', 'items', 'content',
    'description', 'activity'
  ]);
  const IMPORT_STATUS_HEADERS = new Set([
    '状态', '完成', '是否完成', '完成情况', 'status', 'done', 'completed', 'complete', 'finished'
  ]);
  const IMPORT_SKIP_TITLES = new Set([
    ...IMPORT_DATE_HEADERS,
    ...IMPORT_TASK_HEADERS,
    ...IMPORT_STATUS_HEADERS,
    '计划表', '计划清单', '日程', '日程表', '日程安排', '安排表', '每日计划', '每周计划',
    '每月计划', '年度计划', '月计划', '周计划', '日计划', '我的计划', '我的每日计划',
    '日期计划', '日期计划状态', '计划状态',
    'dailyplan', 'weeklyplan', 'monthlyplan', 'yearlyplan', 'schedule', 'tasklist',
    'calendar', 'myplan', 'mydailyplan', 'dateplan', 'dateplanstatus', 'datestatus'
  ]);
  const IMPORT_DONE_STATUS = new Set([
    '1', 'true', 'yes', 'y', 'x', 'done', 'complete', 'completed', 'finished', 'ok',
    '是', '完成', '已完成', '已办'
  ]);
  const IMPORT_DONE_SYMBOLS = new Set(['✓', '✔', '☑', '☒', '√']);

  const IMPORT_MAX_ROWS = 10000;
  const IMPORT_MAX_COLS = 64;
  const importVendorPromises = new Map();

  function normalizeImportLine(value) {
    return String(value == null ? '' : value)
      .replace(/\u200b/g, '')
      .replace(/[\u00a0\u3000]/g, ' ')
      .replace(/[０-９]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 0xFEE0))
      .replace(/[／]/g, '/')
      .replace(/[．]/g, '.')
      .replace(/[－]/g, '-')
      .replace(/[：]/g, ':');
  }

  function normalizeHeaderToken(value) {
    return normalizeImportLine(value)
      .toLowerCase()
      .replace(/[\s\u3000]+/g, '')
      .replace(/[：:，,。.;；、\-—_/\\|()（）]+/g, '');
  }

  function classifyImportHeaderCell(value) {
    const token = normalizeHeaderToken(value);
    if (!token) return '';
    if (IMPORT_DATE_HEADERS.has(token)) return 'date';
    if (IMPORT_TASK_HEADERS.has(token)) return 'task';
    if (IMPORT_STATUS_HEADERS.has(token)) return 'status';
    return '';
  }

  function isImportNoiseLine(value) {
    const normalized = normalizeImportLine(value).trim();
    if (!normalized) return true;
    if (/^(?:file|https?):\/\//i.test(normalized)) return true;
    if (/^(?:page|p\.?)\s*\d+(?:\s*(?:of|\/)\s*\d+)?$/i.test(normalized)) return true;
    if (/^第\s*\d+\s*页(?:\s*共\s*\d+\s*页)?$/i.test(normalized)) return true;
    if (/^[-–—]\s*\d+\s*[-–—]$/.test(normalized)) return true;
    if (/^[\s\-–—|·•.,，、]+$/.test(normalized)) return true;

    const compact = normalizeHeaderToken(normalized);
    if (IMPORT_SKIP_TITLES.has(compact)) return true;

    const tokens = normalized.split(/\s+/).filter(Boolean);
    return tokens.length > 0 && tokens.every((token) => classifyImportHeaderCell(token));
  }

  function matchImportMonthHeading(rawText) {
    let text = normalizeImportLine(rawText).trim();
    text = text.replace(IMPORT_DATE_LABEL_RE, '').trim();
    if (!text) return null;

    let match = IMPORT_MONTH_HEADING_RE.exec(text);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      return year >= 1900 && year <= 2999 && month >= 1 && month <= 12 ? { year, month } : null;
    }

    match = IMPORT_EN_MONTH_HEADING_RE.exec(text);
    if (match) {
      const month = IMPORT_MONTHS[match[1].toLowerCase()];
      const year = Number(match[2]);
      return month && year >= 1900 && year <= 2999 ? { year, month } : null;
    }

    match = IMPORT_YEAR_MONTH_RE.exec(text);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      return year >= 1900 && year <= 2999 && month >= 1 && month <= 12 ? { year, month } : null;
    }

    return null;
  }

  function matchImportDateAtStart(rawText, contextYear, contextMonth) {
    let text = normalizeImportLine(rawText).trimStart();
    text = text.replace(IMPORT_DATE_LABEL_RE, '');
    if (!text) return null;

    let match;
    let year;
    let month;
    let day;
    let hasYear = true;

    match = IMPORT_FULL_DATE_RE.exec(text);
    if (match) {
      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
    } else if ((match = IMPORT_CN_DATE_RE.exec(text))) {
      year = contextYear;
      month = Number(match[1]);
      day = Number(match[2]);
      hasYear = false;
    } else if ((match = IMPORT_EN_MD_RE.exec(text))) {
      const monthNumber = IMPORT_MONTHS[match[1].toLowerCase()];
      if (!monthNumber) return null;
      month = monthNumber;
      day = Number(match[2]);
      year = match[3] ? Number(match[3]) : contextYear;
      hasYear = Boolean(match[3]);
    } else if ((match = IMPORT_EN_DM_RE.exec(text))) {
      const monthNumber = IMPORT_MONTHS[match[2].toLowerCase()];
      if (!monthNumber) return null;
      day = Number(match[1]);
      month = monthNumber;
      year = match[3] ? Number(match[3]) : contextYear;
      hasYear = Boolean(match[3]);
    } else if ((match = IMPORT_SLASH_DATE_RE.exec(text))) {
      const first = Number(match[1]);
      const second = Number(match[2]);
      if (match[3]) {
        year = Number(match[3]);
        if (first > 12 && second <= 12) {
          month = second;
          day = first;
        } else if (first <= 12) {
          month = first;
          day = second;
        } else {
          return null;
        }
        hasYear = true;
      } else if (first <= 12) {
        year = contextYear;
        month = first;
        day = second;
        hasYear = false;
      } else if (second <= 12) {
        year = contextYear;
        month = second;
        day = first;
        hasYear = false;
      } else {
        return null;
      }
    } else if (contextMonth && (match = IMPORT_DAY_ONLY_RE.exec(text))) {
      year = contextYear;
      month = contextMonth;
      day = Number(match[1]);
      hasYear = false;
    } else {
      return null;
    }

    const dateKey = makeDateKey(year, month, day);
    if (!dateKey) return null;

    return {
      dateKey,
      year,
      month,
      day,
      hasYear,
      rest: text.slice(match[0].length)
    };
  }

  function stripImportDateSuffix(rest) {
    let text = String(rest == null ? '' : rest);
    let previous;

    do {
      previous = text;
      text = text.replace(/^\s+/, '');
      text = text.replace(PAREN_WEEKDAY_RE, '');
      text = text.replace(CN_WEEKDAY_RE, '');
      text = text.replace(EN_WEEKDAY_RE, '');
      text = text.replace(/^[\s,，、:：;；|/\-—–·.。]+/, '');
    } while (text !== previous);

    return text.trim();
  }

  function isTimeOnlyText(value) {
    const text = normalizeImportLine(value).trim();
    if (!text) return false;
    return /^(?:(?:上午|下午|早上|晚上|凌晨)\s*)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AaPp][Mm])?$/.test(text);
  }

  function cleanTaskText(value) {
    let text = normalizeImportLine(value).trim();
    if (!text) return null;

    let done = false;
    const closedBox = /^(?:\[\s*(?:x|X|✓|✔)\s*\]|[☑☒✓✔✅])\s*/.exec(text);
    if (closedBox) {
      done = true;
      text = text.slice(closedBox[0].length);
    } else {
      const openBox = /^(?:\[\s*\]|[☐□])\s*/.exec(text);
      if (openBox) text = text.slice(openBox[0].length);
    }

    text = text.replace(/^(?:[-–—]\s+|[•·●○◦▪▫]\s*)/, '');
    text = text.replace(/^(?:\d{1,3}(?:[、)]|\.(?!\d))\s*|[一二三四五六七八九十]+[、.)]\s*|[①-⑳]\s*)/, '');
    text = text.replace(/^(?:计划|任务|plan|task)\s*:\s*/i, '');
    text = text.replace(/\s+/g, ' ').trim();

    if (!text) return null;
    return { text: text.slice(0, MAX_TEXT), done };
  }

  function isStatusDone(value) {
    const token = normalizeImportLine(value).trim().toLowerCase().replace(/[。.!！]+$/g, '');
    return IMPORT_DONE_STATUS.has(token) || IMPORT_DONE_SYMBOLS.has(token);
  }

  function parsePlanText(rawText, fallbackYear) {
    const entries = [];
    const lines = normalizeImportLine(rawText).split(/\n/);
    let contextYear = fallbackYear;
    let contextMonth = null;
    let currentKey = '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (isImportNoiseLine(line)) continue;

      const monthHeading = matchImportMonthHeading(line);
      if (monthHeading) {
        contextYear = monthHeading.year;
        contextMonth = monthHeading.month;
        currentKey = '';
        continue;
      }

      const dateMatch = matchImportDateAtStart(line, contextYear, contextMonth);
      if (dateMatch) {
        const rest = stripImportDateSuffix(dateMatch.rest);
        if (isTimeOnlyText(rest)) continue;

        contextYear = dateMatch.year;
        contextMonth = dateMatch.month;
        currentKey = dateMatch.dateKey;

        if (!rest) continue;
        if (isImportNoiseLine(rest)) continue;

        const task = cleanTaskText(rest);
        if (task) {
          entries.push({ dateKey: dateMatch.dateKey, text: task.text, done: task.done });
        }
        continue;
      }

      const task = cleanTaskText(line);
      if (task) {
        entries.push({ dateKey: currentKey || '', text: task.text, done: task.done });
      }
    }

    return entries;
  }

  function isPdfPageNumberLine(text, y, pageMeta) {
    if (!pageMeta) return false;
    const { pageNumber, pageCount, pageTop, pageBottom } = pageMeta;
    if (!pageNumber || !pageCount || !Number.isFinite(pageTop) || !Number.isFinite(pageBottom)
      || pageTop <= pageBottom) {
      return false;
    }

    const height = pageTop - pageBottom;
    const margin = height * 0.08;
    const nearTop = y >= pageTop - margin;
    const nearBottom = y <= pageBottom + margin;
    if (!nearTop && !nearBottom) return false;

    const normalized = text.replace(/\s+/g, ' ').trim();
    if (!normalized) return false;

    if (/^\d{1,3}$/.test(normalized)) return Number(normalized) === pageNumber;

    if (/^\d{1,3}\s*\/\s*\d{1,3}$/.test(normalized)) {
      const parts = normalized.split(/\s*\/\s*/).map(Number);
      return parts[0] === pageNumber && parts[1] === pageCount;
    }

    if (/^\d{1,3}\s+of\s+\d{1,3}$/i.test(normalized)) {
      const parts = normalized.split(/\s+of\s+/i).map(Number);
      return parts[0] === pageNumber && parts[1] === pageCount;
    }

    const pageMatch = /^(?:page|p\.?)\s*(\d{1,3})(?:\s*(?:of|\/)\s*(\d{1,3}))?$/i.exec(normalized);
    if (pageMatch) {
      return Number(pageMatch[1]) === pageNumber
        && (!pageMatch[2] || Number(pageMatch[2]) === pageCount);
    }

    const cnMatch = /^第\s*(\d{1,3})\s*页(?:\s*共\s*(\d{1,3})\s*页)?$/.exec(normalized);
    if (cnMatch) {
      return Number(cnMatch[1]) === pageNumber
        && (!cnMatch[2] || Number(cnMatch[2]) === pageCount);
    }

    return false;
  }

  function buildPdfLines(items, minHeight, pageMeta) {
    if (!items.length) return [];
    const usable = minHeight > 0 ? items.filter((item) => item.height >= minHeight) : items;
    if (!usable.length) return [];

    const sorted = usable.slice().sort((left, right) => {
      if (right.y !== left.y) return right.y - left.y;
      return left.x - right.x;
    });
    const groups = [];

    for (const item of sorted) {
      const previous = groups[groups.length - 1];
      const tolerance = Math.max(2, Math.max(item.height || 0, previous ? previous.maxHeight : 0) * 0.35);
      if (!previous || Math.abs(item.y - previous.y) > tolerance) {
        groups.push({ y: item.y, maxHeight: item.height || 0, items: [item] });
      } else {
        previous.items.push(item);
        previous.maxHeight = Math.max(previous.maxHeight, item.height || 0);
      }
    }

    const lines = [];
    for (const group of groups) {
      const lineItems = group.items.slice().sort((left, right) => left.x - right.x);
      let text = '';
      let previous = null;

      for (const item of lineItems) {
        if (previous) {
          const gap = item.x - (previous.x + previous.width);
          const fontSize = Math.max(previous.height || 0, item.height || 0, 6);
          if (gap > fontSize * 1.35) {
            if (!text.endsWith('\t')) text += '\t';
          } else if (gap > fontSize * 0.25) {
            if (!/\s$/.test(text) && !/^\s/.test(item.str)) text += ' ';
          }
        }
        text += item.str;
        previous = item;
      }

      const cleaned = text.replace(/[ \t]+$/g, '').trim();
      if (cleaned && !isPdfPageNumberLine(cleaned, group.y, pageMeta)) lines.push(cleaned);
    }

    return lines;
  }

  async function extractPdfText(buffer) {
    const pdfjsLib = await ensurePdfLibrary();
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      isEvalSupported: false
    });

    let pdf;
    try {
      pdf = await loadingTask.promise;
    } catch (error) {
      throw error;
    }

    const pages = [];
    const allItems = [];
    const pageCount = pdf.numPages;

    try {
      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const view = page.view && page.view.length >= 4 ? page.view : null;
        const items = [];

        for (const entry of content.items) {
          if (!entry || typeof entry.str !== 'string' || !entry.str.trim()) continue;
          if (!Array.isArray(entry.transform)) continue;

          const x = Number(entry.transform[4]);
          const y = Number(entry.transform[5]);
          const width = Number(entry.width);
          const height = Math.abs(Number(entry.height) || Number(entry.transform[3]) || 0);
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

          items.push({
            str: entry.str,
            x,
            y,
            width: Number.isFinite(width) && width > 0 ? width : 0,
            height: Number.isFinite(height) ? height : 0
          });
        }

        pages.push({
          items,
          meta: {
            pageNumber,
            pageCount,
            pageTop: view ? Number(view[3]) : 0,
            pageBottom: view ? Number(view[1]) : 0
          }
        });
        allItems.push(...items);
      }
    } finally {
      if (pdf) await pdf.destroy().catch(() => {});
    }

    if (!allItems.length) return '';

    const heights = allItems
      .map((item) => item.height)
      .filter((height) => height > 0)
      .sort((left, right) => left - right);
    const medianHeight = heights.length ? heights[Math.floor(heights.length / 2)] : 0;
    const minHeight = heights.length >= 4 && medianHeight > 0 ? medianHeight * 0.62 : 0;
    const lines = [];

    for (const page of pages) {
      lines.push(...buildPdfLines(page.items, minHeight, page.meta));
    }

    return lines.join('\n');
  }

  function excelSerialDateKey(XLSX, value, date1904) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '';
    try {
      const date = XLSX.SSF.parse_date_code(value, { date1904: Boolean(date1904) });
      if (!date) return '';
      return makeDateKey(date.y, date.m, date.d);
    } catch (error) {
      return '';
    }
  }

  function excelCellInfo(XLSX, cell, date1904) {
    if (!cell) return null;

    let dateKey = '';
    if (cell.t === 'n' && typeof cell.z === 'string') {
      try {
        if (XLSX.SSF.is_date(cell.z)) dateKey = excelSerialDateKey(XLSX, cell.v, date1904);
      } catch (error) {
        dateKey = '';
      }
    } else if (cell.t === 'd' && cell.v instanceof Date && !Number.isNaN(cell.v.getTime())) {
      dateKey = makeDateKey(cell.v.getFullYear(), cell.v.getMonth() + 1, cell.v.getDate());
    }

    let text = '';
    if (cell.t === 's') text = cell.v == null ? '' : String(cell.v);
    else if (cell.t === 'b') text = cell.v ? 'TRUE' : 'FALSE';
    else if (cell.t === 'e') text = '';
    else text = cell.w != null ? String(cell.w) : (cell.v != null ? String(cell.v) : '');
    if (dateKey) text = dateKey;

    return { text, dateKey, type: cell.t, value: cell.v };
  }

  function readExcelRows(XLSX, sheet, date1904) {
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const rowEnd = Math.min(range.e.r, range.s.r + IMPORT_MAX_ROWS - 1);
    const colEnd = Math.min(range.e.c, range.s.c + IMPORT_MAX_COLS - 1);
    const rows = [];

    for (let r = range.s.r; r <= rowEnd; r += 1) {
      const row = [];
      let hasContent = false;

      for (let c = range.s.c; c <= colEnd; c += 1) {
        const info = excelCellInfo(XLSX, sheet[XLSX.utils.encode_cell({ r, c })], date1904);
        if (info && (info.dateKey || String(info.text || '').trim())) hasContent = true;
        row.push(info);
      }

      if (hasContent) rows.push(row);
    }

    return rows;
  }

  function isExcelDateCell(cell, fallbackYear) {
    if (!cell) return false;
    if (cell.dateKey) return true;
    if (cell.type !== 's') return false;

    const match = matchImportDateAtStart(cell.text, fallbackYear, null);
    if (!match) return false;
    const rest = stripImportDateSuffix(match.rest);
    return !rest || isTimeOnlyText(rest);
  }

  function detectExcelDateColumn(rows, dataStart, taskCols, statusCol, fallbackYear) {
    const maxCols = rows.reduce((max, row) => Math.max(max, row.length), 0);
    const taskSet = new Set(taskCols);
    const end = Math.min(rows.length, dataStart + 200);
    let bestCol = -1;
    let bestCount = 0;

    for (let c = 0; c < maxCols; c += 1) {
      if (c === statusCol || taskSet.has(c)) continue;

      let count = 0;
      for (let r = dataStart; r < end; r += 1) {
        if (isExcelDateCell(rows[r][c], fallbackYear)) count += 1;
      }

      if (count > bestCount) {
        bestCount = count;
        bestCol = c;
      }
    }

    return bestCol;
  }

  function parseExcelRows(XLSX, rows, fallbackYear, date1904) {
    const maxCols = rows.reduce((max, row) => Math.max(max, row.length), 0);
    let headerRowIndex = -1;
    let headerInfo = { dateCol: -1, taskCols: [], statusCol: -1 };
    let bestScore = 0;

    const headerLimit = Math.min(rows.length, 12);
    for (let r = 0; r < headerLimit; r += 1) {
      let dateCol = -1;
      let statusCol = -1;
      const taskCols = [];

      for (let c = 0; c < rows[r].length; c += 1) {
        const cell = rows[r][c];
        const kind = cell ? classifyImportHeaderCell(cell.text) : '';
        if (kind === 'date' && dateCol < 0) dateCol = c;
        else if (kind === 'task') taskCols.push(c);
        else if (kind === 'status' && statusCol < 0) statusCol = c;
      }

      const score = (dateCol >= 0 ? 1 : 0) + (taskCols.length ? 1 : 0) + (statusCol >= 0 ? 1 : 0);
      if ((dateCol >= 0 || taskCols.length) && score > bestScore) {
        bestScore = score;
        headerRowIndex = r;
        headerInfo = { dateCol, taskCols, statusCol };
      }
    }

    const dataStart = headerRowIndex + 1;
    if (headerInfo.dateCol < 0) {
      headerInfo.dateCol = detectExcelDateColumn(
        rows,
        dataStart,
        headerInfo.taskCols,
        headerInfo.statusCol,
        fallbackYear
      );
    }

    let taskCols = headerInfo.taskCols.slice();
    if (taskCols.length) {
      taskCols = taskCols.filter((c) => c !== headerInfo.dateCol && c !== headerInfo.statusCol);
    } else {
      for (let c = 0; c < maxCols; c += 1) {
        if (c !== headerInfo.dateCol && c !== headerInfo.statusCol) taskCols.push(c);
      }
    }

    const entries = [];
    let lastDateKey = '';

    for (let r = dataStart; r < rows.length; r += 1) {
      const row = rows[r];
      let rowDateKey = '';
      let dateCellIndex = -1;
      let inlineText = '';

      const consumeDateCell = (index, cell) => {
        if (!cell) return;

        if (cell.dateKey) {
          dateCellIndex = index;
          rowDateKey = cell.dateKey;
          return;
        }

        if (cell.type === 'n' && headerInfo.dateCol >= 0) {
          const serialKey = excelSerialDateKey(XLSX, cell.value, date1904);
          if (serialKey) {
            dateCellIndex = index;
            rowDateKey = serialKey;
            return;
          }
        }

        const match = matchImportDateAtStart(cell.text, fallbackYear, null);
        if (!match) return;

        const rest = stripImportDateSuffix(match.rest);
        dateCellIndex = index;
        rowDateKey = match.dateKey;
        if (rest && !isTimeOnlyText(rest)) inlineText = rest;
      };

      if (headerInfo.dateCol >= 0) {
        consumeDateCell(headerInfo.dateCol, row[headerInfo.dateCol]);
      } else {
        for (let c = 0; c < row.length; c += 1) {
          if (!row[c]) continue;
          consumeDateCell(c, row[c]);
          if (rowDateKey) break;
        }
      }

      if (rowDateKey) lastDateKey = rowDateKey;
      const dateKey = rowDateKey || lastDateKey || '';

      const statusCell = headerInfo.statusCol >= 0 ? row[headerInfo.statusCol] : null;
      const statusDone = statusCell ? isStatusDone(statusCell.text) : false;

      const pushInlineText = (value) => {
        if (!value) return;
        for (const part of String(value).split(/\r?\n/)) {
          const line = normalizeImportLine(part).trim();
          if (!line || isImportNoiseLine(line) || matchImportMonthHeading(line)) continue;
          const task = cleanTaskText(line);
          if (task) {
            entries.push({ dateKey, text: task.text, done: statusDone || task.done });
          }
        }
      };

      pushInlineText(inlineText);

      for (const c of taskCols) {
        if (c === headerInfo.dateCol || c === headerInfo.statusCol) continue;
        if (dateCellIndex === c) continue;

        const cell = row[c];
        if (!cell || cell.text == null) continue;

        for (const part of String(cell.text).split(/\r?\n/)) {
          const line = normalizeImportLine(part).trim();
          if (!line || isImportNoiseLine(line) || matchImportMonthHeading(line)) continue;
          const task = cleanTaskText(line);
          if (task) {
            entries.push({ dateKey, text: task.text, done: statusDone || task.done });
          }
        }
      }
    }

    return entries;
  }

  function parseExcelWorkbook(XLSX, buffer, fallbackYear) {
    const workbook = XLSX.read(new Uint8Array(buffer), {
      type: 'array',
      cellNF: true,
      cellDates: false
    });
    const workbookProps = workbook.Workbook && workbook.Workbook.WBProps;
    const date1904 = Boolean(workbookProps && workbookProps.date1904);
    const entries = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet || !sheet['!ref']) continue;

      const rows = readExcelRows(XLSX, sheet, date1904);
      if (!rows.length) continue;
      entries.push(...parseExcelRows(XLSX, rows, fallbackYear, date1904));
    }

    return entries;
  }

  function createImportError(code) {
    const error = new Error(code);
    error.importCode = code;
    return error;
  }

  function loadVendorScript(relativePath) {
    const url = new URL(relativePath, window.location.href).href;
    if (importVendorPromises.has(url)) return importVendorPromises.get(url);

    const promise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        importVendorPromises.delete(url);
        reject(createImportError('import.loadFailed'));
      };
      document.head.append(script);
    });

    importVendorPromises.set(url, promise);
    return promise;
  }

  async function ensureXlsxLibrary() {
    if (window.XLSX) return window.XLSX;
    await loadVendorScript(IMPORT_VENDOR_SCRIPTS.xlsx);
    if (!window.XLSX) throw createImportError('import.loadFailed');
    return window.XLSX;
  }

  async function ensureMammothLibrary() {
    if (window.mammoth) return window.mammoth;
    await loadVendorScript(IMPORT_VENDOR_SCRIPTS.mammoth);
    if (!window.mammoth) throw createImportError('import.loadFailed');
    return window.mammoth;
  }

  async function ensurePdfLibrary() {
    if (!window.pdfjsLib) {
      await loadVendorScript(IMPORT_VENDOR_SCRIPTS.pdf);
    }
    if (!window.pdfjsLib) throw createImportError('import.loadFailed');

    const workerUrl = new URL(IMPORT_VENDOR_SCRIPTS.pdfWorker, window.location.href).href;
    if (!window.pdfjsWorker) {
      await loadVendorScript(IMPORT_VENDOR_SCRIPTS.pdfWorker);
    }
    if (!window.pdfjsWorker) throw createImportError('import.loadFailed');

    window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
    return window.pdfjsLib;
  }

  async function parseImportFileData(file) {
    const name = String(file && file.name ? file.name : '');
    const extensionMatch = /\.([^.]+)$/.exec(name.toLowerCase());
    const extension = extensionMatch ? extensionMatch[1] : '';
    const fallbackYear = parseDateKey(selectedDate).year;

    if (extension === 'doc') throw createImportError('import.legacyDoc');
    if (!extension) throw createImportError('import.unsupported');

    if (extension === 'xlsx' || extension === 'xls' || extension === 'csv') {
      const buffer = await file.arrayBuffer();
      const XLSX = await ensureXlsxLibrary();
      return parseExcelWorkbook(XLSX, buffer, fallbackYear);
    }

    if (extension === 'docx') {
      const Mammoth = await ensureMammothLibrary();
      const buffer = await file.arrayBuffer();
      const result = await Mammoth.extractRawText({ arrayBuffer: buffer });
      const text = result && typeof result.value === 'string' ? result.value : '';
      if (!text.trim()) throw createImportError('import.noText');
      return parsePlanText(text, fallbackYear);
    }

    if (extension === 'pdf') {
      const buffer = await file.arrayBuffer();
      const text = await extractPdfText(buffer);
      if (!text.trim()) throw createImportError('import.noTextPdf');
      return parsePlanText(text, fallbackYear);
    }

    throw createImportError('import.unsupported');
  }

  function getFocusableIn(container) {
    const selector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll(selector)).filter((element) => {
      if (element.hidden || element.closest('[hidden]')) return false;
      if (element.closest('[inert]')) return false;
      if (element.getAttribute('aria-hidden') === 'true') return false;
      return element.getClientRects().length > 0;
    });
  }

  function handleGlobalModalKeydown(event) {
    if (activeAlert) return;

    if (!activeModal) {
      if (event.key === 'Escape' && menuOpen) {
        event.preventDefault();
        closeMenu();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      if (activeModal === 'calendar') {
        if (calendarBatchMode) {
          if (calendarBatchConfirming) cancelCalendarBatchConfirm();
          else exitCalendarBatchMode();
          return;
        }
        closeCalendar();
      } else {
        closeImport();
      }
      return;
    }

    if (event.key !== 'Tab') return;

    const modal = activeModal === 'calendar'
      ? els.calendarLayer.querySelector('.modal-card')
      : els.importLayer.querySelector('.modal-card');
    if (!modal) return;

    const focusable = getFocusableIn(modal);
    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const current = document.activeElement;
    const inside = modal.contains(current);

    if (event.shiftKey) {
      if (!inside || current === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      }
    } else if (!inside || current === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  function normalizePlanSignature(value) {
    return normalizeImportLine(value).trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function computeImportPlan() {
    const existingSignatures = new Map();
    const existingCounts = new Map();
    const groups = new Map();
    let sourceCount = 0;
    let addedCount = 0;
    let skippedCount = 0;
    let skippedPremiumHint = false;

    for (const entry of importEntriesRaw) {
      if (!entry) continue;
      sourceCount += 1;

      const rawText = String(entry.text == null ? '' : entry.text).trim();
      const text = rawText.slice(0, MAX_TEXT);
      if (!text) continue;

      const targetDate = importMode === 'current'
        ? selectedDate
        : (entry.dateKey && isValidDateKey(entry.dateKey) ? entry.dateKey : selectedDate);

      let signatures = existingSignatures.get(targetDate);
      if (!signatures) {
        signatures = new Set();
        const existing = getPlans(targetDate);
        for (const plan of existing) signatures.add(normalizePlanSignature(plan.text));
        existingSignatures.set(targetDate, signatures);
        existingCounts.set(targetDate, existing.length);
      }

      const signature = normalizePlanSignature(text);
      if (!signature || signatures.has(signature)) {
        skippedCount += 1;
        continue;
      }

      const existingCount = existingCounts.get(targetDate) || 0;
      const pending = groups.get(targetDate);
      const pendingCount = pending ? pending.length : 0;
      const planLimit = isPremium() ? MAX_PLANS_PER_DAY : FREE_MAX_PLANS_PER_DAY;
      if (existingCount + pendingCount >= planLimit) {
        skippedCount += 1;
        if (!isPremium()) skippedPremiumHint = true;
        continue;
      }

      signatures.add(signature);
      if (!pending) groups.set(targetDate, []);
      groups.get(targetDate).push({ text, done: Boolean(entry.done) });
      addedCount += 1;
    }

    const groupList = Array.from(groups.entries())
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([dateKey, entries]) => ({ dateKey, entries }));

    return {
      sourceCount,
      addedCount,
      skippedCount,
      dayCount: groupList.length,
      groups: groupList,
      premiumLimited: skippedPremiumHint
    };
  }

  function renderImportPreview() {
    if (!importEntriesRaw.length) {
      importComputed = null;
      els.importSummary.hidden = true;
      els.importSummary.replaceChildren();
      els.importPreview.hidden = true;
      els.importPreview.replaceChildren();
      els.importConfirmBtn.disabled = true;
      return;
    }

    const computed = computeImportPlan();
    importComputed = computed;

    const summary = document.createDocumentFragment();
    const addSummaryLine = (text) => {
      const line = document.createElement('div');
      line.className = 'import-summary-line';
      line.textContent = text;
      summary.append(line);
    };

    if (computed.addedCount > 0) {
      addSummaryLine(t('import.summaryReady', {
        count: computed.addedCount,
        days: computed.dayCount
      }));
    } else {
      addSummaryLine(t('import.summaryNoNew'));
    }
    if (computed.skippedCount > 0) {
      addSummaryLine(t('import.summarySkipped', { count: computed.skippedCount }));
    }
    if (computed.premiumLimited) {
      addSummaryLine(t('premium.limitRequired'));
    }

    els.importSummary.replaceChildren(summary);
    els.importSummary.hidden = false;

    const preview = document.createDocumentFragment();
    let remaining = IMPORT_PREVIEW_LIMIT;

    if (computed.addedCount > 0) {
      for (const group of computed.groups) {
        if (remaining <= 0) break;

        const groupEntries = group.entries.slice(0, remaining);
        remaining -= groupEntries.length;

        const section = document.createElement('section');
        section.className = 'import-group';

        const head = document.createElement('div');
        head.className = 'import-group-head';
        head.textContent = `${formatFullDate(parseDateKey(group.dateKey))} · ${groupEntries.length}`;
        section.append(head);

        const list = document.createElement('ul');
        list.className = 'import-group-list';
        for (const entry of groupEntries) {
          const item = document.createElement('li');
          item.className = `import-group-item${entry.done ? ' is-done' : ''}`;
          item.textContent = entry.text;
          list.append(item);
        }
        section.append(list);
        preview.append(section);
      }

      if (computed.addedCount > IMPORT_PREVIEW_LIMIT) {
        const more = document.createElement('p');
        more.className = 'import-more';
        more.textContent = t('import.previewMore', {
          shown: IMPORT_PREVIEW_LIMIT,
          total: computed.addedCount
        });
        preview.append(more);
      }
    }

    els.importPreview.replaceChildren(preview);
    els.importPreview.hidden = computed.addedCount === 0;
    els.importConfirmBtn.disabled = importParsing || computed.addedCount === 0;
  }

  function showImportError(error) {
    let message = t('import.readFailed');
    if (error && error.name === 'PasswordException') {
      message = t('import.pdfPassword');
    } else if (error && error.importCode) {
      message = t(error.importCode);
    }

    importEntriesRaw = [];
    importComputed = null;
    els.importStatus.hidden = false;
    els.importStatus.classList.add('is-error');
    els.importStatus.textContent = message;
    els.importSummary.hidden = true;
    els.importSummary.replaceChildren();
    els.importPreview.hidden = true;
    els.importPreview.replaceChildren();
    els.importConfirmBtn.disabled = true;
  }

  function syncImportModeUi() {
    importMode = els.importModeCurrent.checked ? 'current' : 'dates';
    const useCurrent = importMode === 'current';

    els.importModeDatesLabel.classList.toggle('is-selected', !useCurrent);
    els.importModeCurrentLabel.classList.toggle('is-selected', useCurrent);
    els.importModeDatesLabel.classList.toggle('is-disabled', importParsing);
    els.importModeCurrentLabel.classList.toggle('is-disabled', importParsing);
    els.importModeCurrentDate.textContent = t('import.modeCurrentDate', {
      date: formatFullDate(parseDateKey(selectedDate))
    });
  }

  function setImportBusy(busy) {
    els.importModeDates.disabled = busy;
    els.importModeCurrent.disabled = busy;
    els.importPickBtn.disabled = busy;
    els.importConfirmBtn.disabled = busy || !importComputed || importComputed.addedCount === 0;
    els.importModeDatesLabel.classList.toggle('is-disabled', busy);
    els.importModeCurrentLabel.classList.toggle('is-disabled', busy);
  }

  function resetImportState() {
    importParseToken += 1;
    importParsing = false;
    importEntriesRaw = [];
    importComputed = null;
    importMode = 'dates';

    els.importModeDates.checked = true;
    els.importModeCurrent.checked = false;
    els.importFileInput.value = '';
    els.importFileName.textContent = t('import.noFile');
    els.importFileName.title = '';
    els.importStatus.hidden = false;
    els.importStatus.classList.remove('is-error');
    els.importStatus.textContent = t('import.previewEmpty');
    els.importSummary.hidden = true;
    els.importSummary.replaceChildren();
    els.importPreview.hidden = true;
    els.importPreview.replaceChildren();
    els.importTemplateBtn.disabled = false;
    els.importConfirmBtn.disabled = true;
    syncImportModeUi();
    setImportBusy(false);
  }

  function openImport() {
    if (importOpen || activeModal === 'calendar' || activeAlert) return;
    if (menuOpen) closeMenu();

    importReturnFocus = els.importBtn;
    importOpen = true;
    activeModal = 'import';
    resetImportState();
    els.importLayer.hidden = false;
    els.appRoot.inert = true;
    document.body.classList.add('modal-open');

    window.requestAnimationFrame(() => {
      if (importOpen) els.importPickBtn.focus({ preventScroll: true });
    });
  }

  function closeImport(restoreFocus = true) {
    if (!importOpen) return;

    importParseToken += 1;
    importParsing = false;
    importOpen = false;
    if (activeModal === 'import') activeModal = null;
    els.importLayer.hidden = true;
    els.appRoot.inert = false;
    document.body.classList.remove('modal-open');

    const focusTarget = importReturnFocus && document.contains(importReturnFocus)
      ? importReturnFocus
      : els.importBtn;
    importReturnFocus = null;
    if (restoreFocus && focusTarget) focusTarget.focus({ preventScroll: true });
  }

  async function handleImportFile(file) {
    if (!file || importParsing) return;

    const token = importParseToken + 1;
    importParseToken = token;
    importParsing = true;
    importEntriesRaw = [];
    importComputed = null;

    els.importFileName.textContent = file.name;
    els.importFileName.title = file.name;
    els.importStatus.hidden = false;
    els.importStatus.classList.remove('is-error');
    els.importStatus.textContent = t('import.parsing');
    els.importSummary.hidden = true;
    els.importSummary.replaceChildren();
    els.importPreview.hidden = true;
    els.importPreview.replaceChildren();
    setImportBusy(true);

    try {
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      const entries = await parseImportFileData(file);
      if (token !== importParseToken || !importOpen) return;
      if (!entries.length) throw createImportError('import.noText');

      importEntriesRaw = entries;
      importParsing = false;
      setImportBusy(false);
      els.importStatus.hidden = true;
      els.importStatus.classList.remove('is-error');
      els.importStatus.textContent = '';
      renderImportPreview();
    } catch (error) {
      if (token !== importParseToken || !importOpen) return;
      importParsing = false;
      setImportBusy(false);
      showImportError(error);
    }
  }

  function handleImportModeChange() {
    if (importParsing) return;
    syncImportModeUi();
    if (importEntriesRaw.length) renderImportPreview();
  }

  function handleImportConfirm() {
    if (importParsing) return;

    const plan = computeImportPlan();
    importComputed = plan;
    if (!plan.addedCount) {
      renderImportPreview();
      return;
    }

    const shouldMove = importMode === 'dates'
      && plan.groups.length > 0
      && !plan.groups.some((group) => group.dateKey === selectedDate);
    const nextDate = shouldMove ? plan.groups[0].dateKey : selectedDate;

    for (const group of plan.groups) {
      const plans = getPlans(group.dateKey).slice();
      const planLimit = isPremium() ? MAX_PLANS_PER_DAY : FREE_MAX_PLANS_PER_DAY;
      for (const item of group.entries) {
        if (plans.length >= planLimit) break;
        plans.push({
          id: makeId(),
          text: item.text.slice(0, MAX_TEXT),
          done: Boolean(item.done),
          createdAt: Date.now()
        });
      }
      storePlans(group.dateKey, plans);
    }

    saveStore();
    selectedDate = nextDate;
    enteringId = null;
    closeImport();
    renderPlanner();
    els.listRegion.scrollTop = 0;

    showToast(plan.skippedCount > 0
      ? t('import.doneSkipped', { count: plan.addedCount, skipped: plan.skippedCount })
      : t('import.done', { count: plan.addedCount }));
  }

  async function handleImportTemplate() {
    els.importTemplateBtn.disabled = true;
    try {
      const XLSX = await ensureXlsxLibrary();
      const rows = [
        [t('import.templateDate'), t('import.templatePlan'), t('import.templateStatus')],
        [selectedDate, t('import.templateExample1'), ''],
        [selectedDate, t('import.templateExample2'), t('import.templateDoneStatus')],
        [shiftDateKey(selectedDate, 1), t('import.templateExample3'), '']
      ];
      const sheet = XLSX.utils.aoa_to_sheet(rows);
      sheet['!cols'] = [{ wch: 14 }, { wch: 42 }, { wch: 10 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, t('import.templateSheet'));
      XLSX.writeFile(workbook, t('import.templateFileName'));
      showToast(t('import.templateDone'));
    } catch (error) {
      showToast(t('import.templateFailed'));
    } finally {
      els.importTemplateBtn.disabled = false;
    }
  }

  /* ---------- 时间工具 ---------- */

  function getDurationParts(ms) {
    const safeMs = Math.max(0, ms);
    const totalSeconds = Math.floor(safeMs / 1000);
    return {
      hours: Math.floor(totalSeconds / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
      centiseconds: Math.floor((safeMs % 1000) / 10)
    };
  }

  function formatDuration(ms) {
    const parts = getDurationParts(ms);
    return `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
  }

  function clampInteger(value, min, max) {
    const number = Number.parseInt(value, 10);
    if (!Number.isFinite(number)) return min;
    return Math.min(max, Math.max(min, number));
  }

  function updateToolIndicators() {
    els.stopwatchDot.hidden = !(stopwatch.running || stopwatch.elapsedMs > 0);
    els.countdownDot.hidden = countdown.state === 'idle';
    els.alarmDot.hidden = !tools.alarms.some((alarm) => alarm.enabled);
  }

  /* ---------- 计时器 ---------- */

  function stopwatchElapsed() {
    return stopwatch.running
      ? Math.max(0, Date.now() - stopwatch.startAt)
      : stopwatch.elapsedMs;
  }

  function renderStopwatch() {
    const parts = getDurationParts(stopwatchElapsed());
    els.stopwatchMain.textContent = `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
    els.stopwatchCs.textContent = `.${pad(parts.centiseconds)}`;
  }

  function syncStopwatchControls() {
    const elapsed = stopwatchElapsed();
    els.stopwatchToggle.textContent = stopwatch.running
      ? t('common.pause')
      : (elapsed > 0 ? t('common.resume') : t('common.start'));
    els.stopwatchReset.disabled = !stopwatch.running && stopwatch.elapsedMs === 0;
    updateToolIndicators();
  }

  function updateStopwatchView() {
    renderStopwatch();
    syncStopwatchControls();
  }

  function startStopwatchTicker() {
    if (stopwatch.timerId) return;
    stopwatch.timerId = window.setInterval(renderStopwatch, 47);
  }

  function toggleStopwatch() {
    if (stopwatch.running) {
      stopwatch.elapsedMs = Math.max(0, Date.now() - stopwatch.startAt);
      stopwatch.running = false;
      window.clearInterval(stopwatch.timerId);
      stopwatch.timerId = 0;
    } else {
      stopwatch.startAt = Date.now() - stopwatch.elapsedMs;
      stopwatch.running = true;
      startStopwatchTicker();
    }

    updateStopwatchView();
  }

  function resetStopwatch() {
    window.clearInterval(stopwatch.timerId);
    stopwatch.timerId = 0;
    stopwatch.running = false;
    stopwatch.startAt = 0;
    stopwatch.elapsedMs = 0;
    updateStopwatchView();
  }

  /* ---------- 倒计时 ---------- */

  function countdownDurationFromInputs() {
    const hours = clampInteger(els.countdownHours.value, 0, 99);
    const minutes = clampInteger(els.countdownMinutes.value, 0, 59);
    const seconds = clampInteger(els.countdownSeconds.value, 0, 59);
    return (hours * 3600 + minutes * 60 + seconds) * 1000;
  }

  function writeCountdownInputs(ms) {
    const parts = getDurationParts(ms);
    els.countdownHours.value = String(Math.min(parts.hours, 99));
    els.countdownMinutes.value = String(parts.minutes);
    els.countdownSeconds.value = String(parts.seconds);
  }

  function normalizeCountdownInputs() {
    els.countdownHours.value = String(clampInteger(els.countdownHours.value, 0, 99));
    els.countdownMinutes.value = String(clampInteger(els.countdownMinutes.value, 0, 59));
    els.countdownSeconds.value = String(clampInteger(els.countdownSeconds.value, 0, 59));
  }

  function renderCountdownDisplay(msOverride) {
    let ms = msOverride;

    if (ms === undefined) {
      ms = countdown.state === 'running'
        ? Math.max(0, countdown.endAt - Date.now())
        : countdown.remainingMs;
    }

    els.countdownMain.textContent = formatDuration(ms);
  }

  function renderPresetLabels() {
    for (const button of els.countdownPresets) {
      const minutes = Number(button.dataset.seconds) / 60;
      button.textContent = t('countdown.preset', { minutes });
    }
  }

  function syncCountdownControls() {
    const locked = countdown.state !== 'idle';
    const startDisabled = countdown.state === 'finished'
      || (countdown.state === 'idle' && countdown.durationMs <= 0);

    els.countdownToggle.textContent = countdown.state === 'running'
      ? t('common.pause')
      : (countdown.state === 'paused' ? t('common.resume') : t('common.start'));
    els.countdownToggle.disabled = startDisabled;
    els.countdownReset.disabled = countdown.state === 'idle';

    for (const input of [els.countdownHours, els.countdownMinutes, els.countdownSeconds]) {
      input.disabled = locked;
    }

    for (const field of els.durationFields) {
      field.classList.toggle('is-locked', locked);
    }

    for (const button of els.countdownPresets) {
      button.disabled = locked;
      const matches = countdown.state === 'idle'
        && countdown.durationMs === Number(button.dataset.seconds) * 1000;
      button.setAttribute('aria-pressed', String(matches));
    }

    updateToolIndicators();
  }

  function updateCountdownView(msOverride) {
    renderCountdownDisplay(msOverride);
    syncCountdownControls();
  }

  function setCountdownDuration(ms, persistDuration) {
    if (countdown.state !== 'idle') return;

    const maxMs = (99 * 3600 + 59 * 60 + 59) * 1000;
    const duration = Math.min(maxMs, Math.max(0, Math.floor(ms)));
    countdown.durationMs = duration;
    countdown.remainingMs = duration;
    writeCountdownInputs(duration);
    updateCountdownView();

    if (persistDuration) {
      tools.countdownDurationMs = duration;
      saveTools();
    }
  }

  function handleCountdownInput() {
    if (countdown.state !== 'idle') return;

    const duration = countdownDurationFromInputs();
    countdown.durationMs = duration;
    countdown.remainingMs = duration;
    updateCountdownView(duration);
  }

  function toggleCountdown() {
    if (countdown.state === 'running') {
      const remaining = Math.max(0, countdown.endAt - Date.now());

      if (remaining <= 0) {
        finishCountdown();
        return;
      }

      countdown.remainingMs = remaining;
      countdown.endAt = 0;
      countdown.state = 'paused';
      updateCountdownView();
      return;
    }

    if (countdown.state === 'paused') {
      if (countdown.remainingMs <= 0) {
        finishCountdown();
        return;
      }

      countdown.endAt = Date.now() + countdown.remainingMs;
      countdown.state = 'running';
      updateCountdownView();
      return;
    }

    if (countdown.state === 'finished') return;

    normalizeCountdownInputs();
    const duration = countdownDurationFromInputs();

    if (duration <= 0) {
      showToast(t('countdown.needsTime'));
      els.countdownMinutes.focus({ preventScroll: true });
      return;
    }

    countdown.durationMs = duration;
    countdown.remainingMs = duration;
    countdown.endAt = Date.now() + duration;
    countdown.state = 'running';
    tools.countdownDurationMs = duration;
    saveTools();
    updateCountdownView();
  }

  function resetCountdown() {
    countdown.state = 'idle';
    countdown.remainingMs = countdown.durationMs;
    countdown.endAt = 0;
    updateCountdownView();
  }

  function resetCountdownAfterAlert() {
    if (countdown.state !== 'finished') return;
    countdown.state = 'idle';
    countdown.remainingMs = countdown.durationMs;
    countdown.endAt = 0;
    updateCountdownView();
  }

  function finishCountdown() {
    if (countdown.state === 'finished') return;

    countdown.state = 'finished';
    countdown.remainingMs = 0;
    countdown.endAt = 0;
    updateCountdownView();
    enqueueAlert({
      type: 'countdown',
      timeText: '00:00:00',
      messageKey: 'countdown.finishedMessage'
    });
  }

  function checkCountdown(nowMs) {
    if (countdown.state !== 'running') return;

    const remaining = countdown.endAt - nowMs;
    if (remaining <= 0) finishCountdown();
    else renderCountdownDisplay(remaining);
  }

  function initCountdown() {
    const saved = Number(tools.countdownDurationMs);
    const maxMs = (99 * 3600 + 59 * 60 + 59) * 1000;
    const duration = Number.isFinite(saved) && saved >= 1000 && saved <= maxMs
      ? Math.floor(saved)
      : COUNTDOWN_DEFAULT_MS;

    countdown.state = 'idle';
    countdown.durationMs = duration;
    countdown.remainingMs = duration;
    countdown.endAt = 0;
    writeCountdownInputs(duration);
    updateCountdownView();
  }

  /* ---------- 闹钟 ---------- */

  function isAutoAlarmLabel(label) {
    const value = String(label || '').trim();
    return !value || value === '闹钟' || value.toLowerCase() === 'alarm';
  }

  function displayAlarmLabel(alarm) {
    return isAutoAlarmLabel(alarm.label) ? t('alarm.defaultLabel') : alarm.label;
  }

  function syncAlarmRuntime() {
    alarmRuntime.clear();
    const now = Date.now();

    for (const alarm of tools.alarms) {
      if (alarm.enabled) {
        alarmRuntime.set(alarm.id, nextAlarmEpoch(alarm.time, now));
      }
    }
  }

  function scheduleAlarm(alarm, now = Date.now()) {
    if (alarm.enabled) {
      alarmRuntime.set(alarm.id, nextAlarmEpoch(alarm.time, now));
    } else {
      alarmRuntime.delete(alarm.id);
    }
  }

  function checkAlarms(nowMs) {
    for (const alarm of tools.alarms) {
      if (!alarm.enabled) continue;

      const fireAt = alarmRuntime.get(alarm.id);
      if (fireAt === undefined) {
        alarmRuntime.set(alarm.id, nextAlarmEpoch(alarm.time, nowMs));
        continue;
      }

      if (nowMs >= fireAt) {
        alarmRuntime.set(alarm.id, nextAlarmEpoch(alarm.time, nowMs));
        enqueueAlert({
          type: 'alarm',
          timeText: alarm.time,
          messageText: displayAlarmLabel(alarm)
        });
      }
    }
  }

  function updateAlarmAddButton() {
    els.alarmAddBtn.disabled = !normalizeAlarmTime(els.alarmTimeInput.value);
  }

  function syncAlarmEditorState() {
    const editing = editingAlarmId !== null;
    els.alarmAddBtn.textContent = t(editing ? 'common.save' : 'common.add');
    els.alarmCancelBtn.hidden = !editing;
    updateAlarmAddButton();
  }

  function renderAlarms() {
    if (editingAlarmId && !tools.alarms.some((alarm) => alarm.id === editingAlarmId)) {
      editingAlarmId = null;
      els.alarmLabelInput.value = '';
      els.alarmTimeInput.value = defaultAlarmTime();
      syncAlarmEditorState();
    }

    const sorted = tools.alarms
      .slice()
      .sort((a, b) => a.time.localeCompare(b.time));
    const fragment = document.createDocumentFragment();

    for (const alarm of sorted) {
      const displayLabel = displayAlarmLabel(alarm);
      const item = document.createElement('li');
      item.className = `alarm-item${alarm.enabled ? '' : ' is-off'}${alarm.id === editingAlarmId ? ' is-editing' : ''}`;
      item.dataset.id = alarm.id;
      item.setAttribute('role', 'listitem');

      const info = document.createElement('div');
      info.className = 'alarm-info';

      const timeRow = document.createElement('div');
      timeRow.className = 'alarm-time-row';

      const time = document.createElement('span');
      time.className = 'alarm-time';
      time.textContent = alarm.time;

      const repeat = document.createElement('span');
      repeat.className = 'alarm-repeat';
      repeat.textContent = t('alarm.daily');

      const label = document.createElement('span');
      label.className = 'alarm-label';
      label.textContent = displayLabel;

      timeRow.append(time, repeat);
      info.append(timeRow, label);

      const toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.className = 'alarm-switch';
      toggle.checked = alarm.enabled;
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-label', t(alarm.enabled ? 'alarm.switchOff' : 'alarm.switchOn', {
        time: alarm.time,
        label: displayLabel
      }));
      toggle.addEventListener('change', () => setAlarmEnabled(alarm.id, toggle.checked));

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'icon-action alarm-edit';
      editButton.title = t('alarm.editTitle');
      editButton.setAttribute('aria-label', t('alarm.editAria', {
        time: alarm.time,
        label: displayLabel
      }));
      editButton.innerHTML = EDIT_ICON;
      editButton.addEventListener('click', () => startEditingAlarm(alarm.id));

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'icon-action';
      deleteButton.title = t('alarm.deleteTitle');
      deleteButton.setAttribute('aria-label', t('alarm.deleteAria', {
        time: alarm.time,
        label: displayLabel
      }));
      deleteButton.innerHTML = DELETE_ICON;
      deleteButton.addEventListener('click', (event) => {
        deleteAlarm(alarm.id, event.detail === 0);
      });

      item.append(info, toggle, editButton, deleteButton);
      fragment.append(item);
    }

    els.alarmList.replaceChildren(fragment);
    els.alarmList.hidden = sorted.length === 0;
    els.alarmEmpty.hidden = sorted.length > 0;
    updateToolIndicators();
  }

  function startEditingAlarm(id) {
    const alarm = tools.alarms.find((item) => item.id === id);
    if (!alarm) return;

    editingAlarmId = id;
    els.alarmTimeInput.value = alarm.time;
    els.alarmLabelInput.value = isAutoAlarmLabel(alarm.label) ? '' : alarm.label;
    syncAlarmEditorState();
    renderAlarms();
    els.alarmForm.scrollIntoView({ block: 'nearest' });
    els.alarmTimeInput.focus({ preventScroll: true });
  }

  function resetAlarmForm({ resetTime = true } = {}) {
    editingAlarmId = null;
    els.alarmLabelInput.value = '';
    if (resetTime) els.alarmTimeInput.value = defaultAlarmTime();
    syncAlarmEditorState();
    renderAlarms();
  }

  function submitAlarm() {
    const time = normalizeAlarmTime(els.alarmTimeInput.value);

    if (!time) {
      showToast(t('alarm.invalid'));
      els.alarmTimeInput.focus({ preventScroll: true });
      return;
    }

    const label = els.alarmLabelInput.value.trim().slice(0, MAX_ALARM_LABEL);

    if (editingAlarmId !== null) {
      const alarm = tools.alarms.find((item) => item.id === editingAlarmId);
      if (!alarm) {
        resetAlarmForm();
        return;
      }

      alarm.time = time;
      alarm.label = label;
      scheduleAlarm(alarm);
      saveTools();
      resetAlarmForm();
      showToast(t('alarm.updated', { time }));
      return;
    }

    const alarm = {
      id: makeId('alarm'),
      time,
      label,
      enabled: true
    };

    if (!isPremium() && tools.alarms.length >= FREE_MAX_ALARMS) {
      showToast(t('premium.alarmLimit'));
      return;
    }

    tools.alarms.push(alarm);
    scheduleAlarm(alarm);
    saveTools();
    els.alarmLabelInput.value = '';
    updateAlarmAddButton();
    renderAlarms();
    showToast(t('alarm.added', { time }));
  }

  function setAlarmEnabled(id, enabled) {
    const alarm = tools.alarms.find((item) => item.id === id);
    if (!alarm) return;

    alarm.enabled = enabled;
    scheduleAlarm(alarm);
    saveTools();

    const item = Array.from(els.alarmList.children).find((child) => child.dataset.id === id);
    if (item) {
      item.classList.toggle('is-off', !enabled);
      const toggle = item.querySelector('.alarm-switch');
      if (toggle) {
        toggle.setAttribute('aria-label', t(enabled ? 'alarm.switchOff' : 'alarm.switchOn', {
          time: alarm.time,
          label: displayAlarmLabel(alarm)
        }));
      }
    }

    updateToolIndicators();
  }

  function deleteAlarm(id, viaKeyboard) {
    const alarm = tools.alarms.find((item) => item.id === id);
    if (!alarm) return;

    tools.alarms = tools.alarms.filter((item) => item.id !== id);
    alarmRuntime.delete(id);

    if (editingAlarmId === id) {
      editingAlarmId = null;
      els.alarmLabelInput.value = '';
      els.alarmTimeInput.value = defaultAlarmTime();
    }

    saveTools();
    syncAlarmEditorState();
    renderAlarms();

    if (viaKeyboard) els.alarmTimeInput.focus({ preventScroll: true });
  }

  function initAlarms() {
    if (!els.alarmTimeInput.value) {
      els.alarmTimeInput.value = defaultAlarmTime();
    }
    els.alarmLabelInput.value = '';
    syncAlarmEditorState();
    syncAlarmRuntime();
    renderAlarms();
  }

  /* ---------- 提示音与提醒 ---------- */

  function prepareAudio() {
    try {
      if (!audioContext) {
        const AudioConstructor = window.AudioContext || window.webkitAudioContext;
        if (!AudioConstructor) return null;
        audioContext = new AudioConstructor();
      }

      if (audioContext.state === 'suspended') {
        audioContext.resume().catch(() => {});
      }

      return audioContext;
    } catch (error) {
      return null;
    }
  }

  function playChime() {
    const context = prepareAudio();
    if (!context || context.state !== 'running') return;

    const startAt = context.currentTime + 0.02;
    const notes = [
      [659.25, 0],
      [880, 0.17],
      [1046.5, 0.34],
      [880, 0.51]
    ];

    for (const [frequency, offset] of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const noteStart = startAt + offset;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.18, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.38);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.42);
    }
  }

  function startRingingSound() {
    stopRingingSound();
    playChime();
    ringIntervalId = window.setInterval(playChime, 1700);
    ringStopTimerId = window.setTimeout(() => {
      window.clearInterval(ringIntervalId);
      ringIntervalId = 0;
    }, 60000);
  }

  function stopRingingSound() {
    if (ringIntervalId) {
      window.clearInterval(ringIntervalId);
      ringIntervalId = 0;
    }

    if (ringStopTimerId) {
      window.clearTimeout(ringStopTimerId);
      ringStopTimerId = 0;
    }
  }

  function renderActiveAlert() {
    if (!activeAlert) return;

    els.alertTypeLabel.textContent = t(activeAlert.type === 'alarm' ? 'alert.alarmType' : 'alert.countdownType');
    els.alertTime.textContent = activeAlert.timeText;
    els.alertMessage.textContent = activeAlert.messageKey
      ? t(activeAlert.messageKey)
      : (activeAlert.messageText || '');
    els.alertLayer.dataset.type = activeAlert.type;
  }

  function enqueueAlert(alert) {
    if (settings.dnd) return;
    alertQueue.push(alert);
    if (!activeAlert) showNextAlert();
  }

  function showNextAlert() {
    if (!alertQueue.length) {
      activeAlert = null;
      stopRingingSound();
      els.alertLayer.hidden = true;
      document.body.classList.remove('alert-open');

      const focusTarget = alertReturnFocus;
      alertReturnFocus = null;
      if (focusTarget && document.contains(focusTarget)) {
        focusTarget.focus({ preventScroll: true });
      }
      return;
    }

    if (els.alertLayer.hidden) {
      alertReturnFocus = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    }

    activeAlert = alertQueue.shift();
    renderActiveAlert();
    els.alertLayer.hidden = false;
    document.body.classList.add('alert-open');
    startRingingSound();

    window.requestAnimationFrame(() => {
      if (activeAlert) els.alertStop.focus({ preventScroll: true });
    });
  }

  function dismissAlert() {
    if (!activeAlert) return;

    const dismissed = activeAlert;
    stopRingingSound();
    activeAlert = null;

    if (dismissed.type === 'countdown') resetCountdownAfterAlert();
    showNextAlert();
  }

  function clearAlertsForDnd() {
    alertQueue = [];
    showNextAlert();
    if (countdown.state === 'finished') resetCountdownAfterAlert();
    updateCountdownView();
  }

  /* ---------- 外观、时区与语言 ---------- */

  function applyThemeToDocument() {
    const theme = settings.theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#ffffff' : '#000000');
  }

  function renderTimezoneOptions() {
    const fragment = document.createDocumentFragment();
    const nowMs = Date.now();

    for (const zone of TIMEZONES) {
      const option = document.createElement('option');
      option.value = zone.id;
      option.textContent = `${zone[settings.lang]} · ${getOffsetLabelAt(zone.id, nowMs)}`;
      fragment.append(option);
    }

    els.timezoneSelect.replaceChildren(fragment);
    els.timezoneSelect.value = normalizeTimeZone(settings.timeZone);
  }

  function syncLanguageButtons() {
    els.langZhBtn.setAttribute('aria-pressed', String(settings.lang === 'zh'));
    els.langEnBtn.setAttribute('aria-pressed', String(settings.lang === 'en'));
  }

  function refreshAllUi() {
    document.documentElement.lang = settings.lang === 'en' ? 'en' : 'zh-CN';
    document.title = t('app.title');
    applyThemeToDocument();
    applyStaticTranslations();
    renderTimezoneOptions();
    renderClock(getZonedNow());
    renderPlanner();
    renderStopwatch();
    syncStopwatchControls();
    renderPresetLabels();
    renderCountdownDisplay();
    syncCountdownControls();
    renderAlarms();
    syncAlarmEditorState();
    syncLanguageButtons();
    updateAddButton();
    updateStorageWarning();
    updateDockControls();
    updateKeepAwakeUi();
    renderPremiumUi();
    syncWakeLock();

    if (importOpen) {
      syncImportModeUi();
      if (!importParsing && importEntriesRaw.length) renderImportPreview();
    }

    if (activeAlert) renderActiveAlert();
  }

  function renderPremiumUi() {
    if (!els.premiumSection) return;
    const pro = isPremium();

    if (els.premiumStatus) {
      els.premiumStatus.textContent = pro ? t('premium.proHint') : t('premium.freeHint');
      els.premiumStatus.classList.toggle('is-pro', pro);
    }

    if (els.premiumActivateWrap) {
      els.premiumActivateWrap.hidden = pro;
    }

    if (els.premiumCodeInput) {
      els.premiumCodeInput.placeholder = t('premium.codePlaceholder');
    }
  }

  function activatePremium() {
    if (!els.premiumCodeInput) return;
    const code = els.premiumCodeInput.value.trim();

    if (!isValidLicenseCode(code)) {
      showToast(t('premium.invalid'));
      return;
    }

    try {
      window.localStorage.setItem('pime.license.v1', JSON.stringify({ plan: 'pro', code }));
    } catch (error) {
      showToast(t('storage.warning'));
      return;
    }

    els.premiumCodeInput.value = '';
    renderPremiumUi();
    showToast(t('premium.activated'));
  }

  function setTheme(nextTheme, persist = true) {
    const theme = nextTheme === 'light' ? 'light' : 'dark';
    if (settings.theme === theme) return;
    settings.theme = theme;
    if (persist) saveTools();
    applyThemeToDocument();
    updateDockControls();
    updateStorageWarning();
  }

  function setLanguage(nextLang, persist = true) {
    const lang = nextLang === 'en' ? 'en' : 'zh';
    if (settings.lang === lang) return;
    settings.lang = lang;
    if (persist) saveTools();
    refreshAllUi();
  }

  function applyTimeZoneChange(previousToday) {
    const now = getZonedNow();
    const wasViewingToday = selectedDate === previousToday;
    todayKey = now.dateKey;
    let dateChanged = false;

    if (wasViewingToday && selectedDate !== todayKey) {
      selectedDate = todayKey;
      enteringId = null;
      dateChanged = true;
    }

    syncAlarmRuntime();
    return dateChanged;
  }

  function setTimeZone(nextZone, persist = true) {
    const zone = normalizeTimeZone(nextZone);
    if (settings.timeZone === zone) return;

    const previousToday = todayKey;
    settings.timeZone = zone;
    if (persist) saveTools();
    const dateChanged = applyTimeZoneChange(previousToday);
    refreshAllUi();

    if (dateChanged) els.listRegion.scrollTop = 0;
  }

  function toggleTheme() {
    setTheme(settings.theme === 'dark' ? 'light' : 'dark', true);
  }

  function setDnd(enabled, persist = true) {
    const next = Boolean(enabled);
    if (settings.dnd === next) return;

    settings.dnd = next;
    if (persist) saveTools();
    if (next) clearAlertsForDnd();
    updateDockControls();
    if (persist) showToast(t(next ? 'dnd.toastOn' : 'dnd.toastOff'));
  }

  function toggleDnd() {
    setDnd(!settings.dnd, true);
  }

  /* ---------- 全屏 ---------- */

  function isWindowFullscreen() {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    return finePointer
      && window.innerWidth >= window.screen.width - 1
      && window.innerHeight >= window.screen.height - 1
      && window.outerWidth >= window.screen.width - 1
      && window.outerHeight >= window.screen.height - 1;
  }

  function isWakeLockSupported() {
    return Boolean(navigator.wakeLock && typeof navigator.wakeLock.request === 'function');
  }

  function isAppFullscreen() {
    return Boolean(document.fullscreenElement) || isWindowFullscreen();
  }

  function shouldUseWakeLock() {
    return settings.keepAwake !== false
      && isWakeLockSupported()
      && document.visibilityState === 'visible'
      && isAppFullscreen();
  }

  function releaseWakeLock() {
    const sentinel = wakeLockSentinel;
    wakeLockSentinel = null;
    if (!sentinel) return;

    try {
      const released = sentinel.release();
      if (released && typeof released.catch === 'function') released.catch(() => {});
    } catch (error) {
      // The browser may have already released the lock.
    }
  }

  async function syncWakeLock() {
    if (!shouldUseWakeLock()) {
      releaseWakeLock();
      if (wakeLockFailed && (!isAppFullscreen() || settings.keepAwake === false)) {
        wakeLockFailed = false;
        wakeLockFailureNotified = false;
        updateKeepAwakeUi();
      }
      return;
    }

    if (wakeLockSentinel || wakeLockRequesting) return;
    wakeLockRequesting = true;

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (!shouldUseWakeLock()) {
        try {
          const released = sentinel.release();
          if (released && typeof released.catch === 'function') released.catch(() => {});
        } catch (error) {
          // The browser may have already released the lock.
        }
        return;
      }

      wakeLockSentinel = sentinel;
      wakeLockFailed = false;
      wakeLockFailureNotified = false;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel !== sentinel) return;
        wakeLockSentinel = null;
        updateKeepAwakeUi();
      });
      updateKeepAwakeUi();
    } catch (error) {
      if (shouldUseWakeLock()) {
        wakeLockFailed = true;
        if (!wakeLockFailureNotified) {
          wakeLockFailureNotified = true;
          showToast(t('menu.keepAwakeFailed'));
        }
      }
      updateKeepAwakeUi();
    } finally {
      wakeLockRequesting = false;
    }
  }

  function updateKeepAwakeUi() {
    if (!els.keepAwakeSwitch || !els.keepAwakeHint) return;

    const supported = isWakeLockSupported();
    els.keepAwakeSwitch.checked = settings.keepAwake !== false;
    els.keepAwakeSwitch.disabled = !supported;

    let hintKey = 'menu.keepAwakeHint';
    if (!supported) hintKey = 'menu.keepAwakeUnsupported';
    else if (wakeLockFailed) hintKey = 'menu.keepAwakeFailed';
    els.keepAwakeHint.textContent = t(hintKey);
  }

  function setKeepAwake(enabled, persist = true) {
    settings.keepAwake = enabled !== false;
    if (persist) saveTools();
    wakeLockFailed = false;
    wakeLockFailureNotified = false;
    updateKeepAwakeUi();
    syncWakeLock();
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      if (isWindowFullscreen()) {
        showToast(t('fullscreen.nativeHint'));
        return;
      }

      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        return;
      }

      showToast(t('fullscreen.unsupported'));
    } catch (error) {
      showToast(t('fullscreen.failed'));
    }
  }

  function updateFullscreenControl() {
    const active = Boolean(document.fullscreenElement);
    const native = !active && isWindowFullscreen();

    els.fullscreenIcon.innerHTML = active ? FULLSCREEN_EXIT_ICON : FULLSCREEN_ICON;

    if (active) {
      els.fullscreenBtn.setAttribute('aria-label', t('fullscreen.exit'));
      els.fullscreenBtn.title = t('fullscreen.exitTitle');
    } else if (native) {
      els.fullscreenBtn.setAttribute('aria-label', t('fullscreen.nativeAria'));
      els.fullscreenBtn.title = t('fullscreen.nativeTitle');
    } else {
      els.fullscreenBtn.setAttribute('aria-label', t('fullscreen.enter'));
      els.fullscreenBtn.title = t('fullscreen.enterTitle');
    }

    syncWakeLock();
  }

  /* ---------- 右上角菜单 ---------- */

  function updateDockControls() {
    const openLabel = t('menu.openAria');
    const openTitle = t('menu.openTitle');
    const closeLabel = t('menu.closeAria');
    const closeTitle = t('menu.closeTitle');

    els.menuToggleBtn.setAttribute('aria-expanded', String(menuOpen));
    els.menuToggleBtn.setAttribute('aria-label', menuOpen ? closeLabel : openLabel);
    els.menuToggleBtn.title = menuOpen ? closeTitle : openTitle;

    els.menuCloseBtn.setAttribute('aria-label', closeLabel);
    els.menuCloseBtn.title = closeTitle;

    const themeLabel = t(settings.theme === 'dark' ? 'theme.toDay' : 'theme.toNight');
    els.themeToggleBtn.setAttribute('aria-label', themeLabel);
    els.themeToggleBtn.title = themeLabel;

    const dndLabel = t(settings.dnd ? 'dnd.ariaOn' : 'dnd.ariaOff');
    els.dndToggleBtn.setAttribute('aria-pressed', String(settings.dnd));
    els.dndToggleBtn.setAttribute('aria-label', dndLabel);
    els.dndToggleBtn.title = dndLabel;

    els.countdownFootnote.textContent = t(settings.dnd ? 'countdown.footnoteDnd' : 'countdown.footnote');
    els.alarmFootnote.textContent = t(settings.dnd ? 'alarm.footnoteDnd' : 'alarm.footnote');

    updateFullscreenControl();
  }

  function openMenu() {
    if (menuOpen || activeAlert || activeModal) return;

    menuReturnFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : els.menuToggleBtn;
    menuOpen = true;
    els.sideMenu.removeAttribute('inert');
    els.sideMenu.setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-open');
    renderTimezoneOptions();
    updateDockControls();
    window.requestAnimationFrame(() => {
      if (menuOpen) els.timezoneSelect.focus({ preventScroll: true });
    });
  }

  function closeMenu() {
    if (!menuOpen) return;

    menuOpen = false;
    els.sideMenu.setAttribute('inert', '');
    els.sideMenu.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
    updateDockControls();

    const focusTarget = menuReturnFocus && document.contains(menuReturnFocus)
      ? menuReturnFocus
      : els.menuToggleBtn;
    menuReturnFocus = null;
    focusTarget.focus({ preventScroll: true });
  }

  function toggleMenu() {
    if (menuOpen) closeMenu();
    else openMenu();
  }

  /* ---------- 时钟驱动与提示 ---------- */

  function showToast(message) {
    window.clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  function tick() {
    const nowMs = Date.now();
    const now = getZonedNow(settings.timeZone, nowMs);
    renderClock(now);
    checkDateRollover(now);
    checkCountdown(nowMs);
    checkAlarms(nowMs);
  }

  /* ---------- 事件 ---------- */

  function bindEvents() {
    els.menuToggleBtn.addEventListener('click', toggleMenu);
    els.menuCloseBtn.addEventListener('click', closeMenu);
    els.themeToggleBtn.addEventListener('click', toggleTheme);
    els.fullscreenBtn.addEventListener('click', toggleFullscreen);
    els.dndToggleBtn.addEventListener('click', toggleDnd);

    els.calendarTriggerBtn.addEventListener('click', openCalendar);
    els.calendarCloseBtn.addEventListener('click', () => closeCalendar());
    els.calendarPrevBtn.addEventListener('click', () => shiftCalendarMonth(-1));
    els.calendarNextBtn.addEventListener('click', () => shiftCalendarMonth(1));
    els.calendarTodayBtn.addEventListener('click', handleCalendarTodayClick);
    els.calendarBatchBtn.addEventListener('click', enterCalendarBatchMode);
    els.calendarBatchSelectAllBtn.addEventListener('click', toggleCalendarBatchMonthSelection);
    els.calendarBatchCancelBtn.addEventListener('click', handleCalendarBatchCancel);
    els.calendarBatchDeleteBtn.addEventListener('click', handleCalendarBatchDelete);
    els.calendarBody.addEventListener('keydown', handleCalendarGridKeydown);
    els.calendarLayer.addEventListener('click', (event) => {
      if (event.target === els.calendarLayer || event.target.classList.contains('modal-backdrop')) {
        closeCalendar();
      }
    });

    if (els.premiumActivateBtn) {
      els.premiumActivateBtn.addEventListener('click', activatePremium);
    }
    if (els.premiumCodeInput) {
      els.premiumCodeInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          activatePremium();
        }
      });
    }

    els.importBtn.addEventListener('click', openImport);
    els.importCloseBtn.addEventListener('click', () => closeImport());
    els.importCancelBtn.addEventListener('click', () => closeImport());
    els.importPickBtn.addEventListener('click', () => {
      els.importFileInput.value = '';
      els.importFileInput.click();
    });
    els.importFileInput.addEventListener('change', (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) handleImportFile(file);
    });
    els.importModeDates.addEventListener('change', handleImportModeChange);
    els.importModeCurrent.addEventListener('change', handleImportModeChange);
    els.importConfirmBtn.addEventListener('click', handleImportConfirm);
    els.importTemplateBtn.addEventListener('click', handleImportTemplate);
    els.importLayer.addEventListener('click', (event) => {
      if (event.target === els.importLayer || event.target.classList.contains('modal-backdrop')) {
        closeImport();
      }
    });

    els.langZhBtn.addEventListener('click', () => setLanguage('zh'));
    els.langEnBtn.addEventListener('click', () => setLanguage('en'));
    els.keepAwakeSwitch.addEventListener('change', () => {
      setKeepAwake(els.keepAwakeSwitch.checked, true);
    });
    els.timezoneSelect.addEventListener('change', () => {
      setTimeZone(els.timezoneSelect.value);
    });

    els.stopwatchToggle.addEventListener('click', toggleStopwatch);
    els.stopwatchReset.addEventListener('click', resetStopwatch);
    els.countdownToggle.addEventListener('click', toggleCountdown);
    els.countdownReset.addEventListener('click', resetCountdown);

    for (const input of [els.countdownHours, els.countdownMinutes, els.countdownSeconds]) {
      input.addEventListener('input', handleCountdownInput);
      input.addEventListener('blur', () => {
        normalizeCountdownInputs();
        handleCountdownInput();

        if (countdown.state === 'idle') {
          tools.countdownDurationMs = countdown.durationMs;
          saveTools();
        }
      });
    }

    for (const button of els.countdownPresets) {
      button.addEventListener('click', () => {
        if (countdown.state !== 'idle') return;
        setCountdownDuration(Number(button.dataset.seconds) * 1000, true);
      });
    }

    els.alarmForm.addEventListener('submit', (event) => {
      event.preventDefault();
      submitAlarm();
    });
    els.alarmCancelBtn.addEventListener('click', () => resetAlarmForm());
    els.alarmTimeInput.addEventListener('input', updateAlarmAddButton);
    els.alarmTimeInput.addEventListener('change', updateAlarmAddButton);
    els.alarmTimePicker.addEventListener('click', () => {
      if (typeof els.alarmTimeInput.showPicker === 'function') {
        try {
          els.alarmTimeInput.showPicker();
        } catch (error) {
          els.alarmTimeInput.focus({ preventScroll: true });
        }
      } else {
        els.alarmTimeInput.focus({ preventScroll: true });
      }
    });

    els.alertStop.addEventListener('click', dismissAlert);

    window.addEventListener('pointerdown', prepareAudio, { capture: true, passive: true });
    window.addEventListener('keydown', prepareAudio, { capture: true });
    window.addEventListener('focus', syncWakeLock);
    window.addEventListener('pointerdown', syncWakeLock, { passive: true });

    document.addEventListener('keydown', (event) => {
      if (!activeAlert) return;

      if (event.key === 'Tab') {
        event.preventDefault();
        els.alertStop.focus({ preventScroll: true });
      }
    });

    document.addEventListener('keydown', handleGlobalModalKeydown);

    els.addForm.addEventListener('submit', (event) => {
      event.preventDefault();
      addPlan();
    });

    els.planInput.addEventListener('input', updateAddButton);
    els.prevDayBtn.addEventListener('click', () => changeDate(-1));
    els.nextDayBtn.addEventListener('click', () => changeDate(1));
    els.todayBtn.addEventListener('click', goToToday);

    document.addEventListener('fullscreenchange', updateFullscreenControl);
    window.addEventListener('resize', updateFullscreenControl);
    window.addEventListener('load', updateFullscreenControl);
    window.addEventListener('pageshow', updateFullscreenControl);
    window.setTimeout(updateFullscreenControl, 400);

    window.addEventListener('storage', (event) => {
      if (event.storageArea && event.storageArea !== window.localStorage) return;

      if (event.key === STORE_KEY) {
        data = readStore();
        renderPlanner();
        if (importOpen && importEntriesRaw.length && !importParsing) renderImportPreview();
        return;
      }

      if (event.key === TOOLS_KEY || event.key === null) {
        const previousToday = todayKey;
        const previousZone = settings.timeZone;
        const previousDuration = tools.countdownDurationMs;
        const previousDnd = settings.dnd;

        tools = readTools();
        settings = tools.settings;

        let dateChanged = false;
        if (previousZone !== settings.timeZone) {
          dateChanged = applyTimeZoneChange(previousToday);
        } else {
          syncAlarmRuntime();
        }

        if (event.key === null) {
          data = readStore();
        }

        if (countdown.state === 'idle' && tools.countdownDurationMs !== previousDuration) {
          initCountdown();
        }

        if (editingAlarmId && !tools.alarms.some((alarm) => alarm.id === editingAlarmId)) {
          editingAlarmId = null;
          els.alarmLabelInput.value = '';
          els.alarmTimeInput.value = defaultAlarmTime();
        }

        refreshAllUi();
        if (!previousDnd && settings.dnd) clearAlertsForDnd();
        if (dateChanged) els.listRegion.scrollTop = 0;
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        tick();
        updateStopwatchView();
      }
      syncWakeLock();
    });

    window.addEventListener('pagehide', releaseWakeLock);
  }

  /* ---------- 启动 ---------- */

  function initApp() {
    tools = readTools();
    settings = tools.settings;
    data = readStore();

    const now = getZonedNow();
    todayKey = now.dateKey;
    selectedDate = now.dateKey;

    applyThemeToDocument();
    initCountdown();
    initAlarms();
    refreshAllUi();
    updateFullscreenControl();
    bindEvents();

    window.setInterval(tick, 250);
  }

  initApp();
})();
