'use strict';

// Copy in both languages follows the same project and the same evaluation split.
let lang = 'en';
try {
  if (localStorage.getItem('zl-portfolio-lang-v1') === 'zh') lang = 'zh';
} catch {}
const t = (en, zh) => (lang === 'zh' ? zh : en);
const words = () => ({
  skip: t('Skip to projects', '跳到项目'),
  projects: t('Projects', '项目'),
  experience: t('Experience', '经历'),
  about: t('About', '关于我'),
  contact: t('Contact', '联系我'),
  role: t('Algorithm Engineer', '算法工程师'),
  explore: t('Explore projects', '浏览项目'),
  work: t('Selected projects', '精选项目'),
  career: t('Research & experience', '研究与实习'),
  me: t('About me', '关于我'),
  skills: t('Skills & tools', '技能与工具'),
  touch: t('Get in touch', '联系我'),
  credits: t('Credits', '制作与署名'),
  back: t('Back to top', '回到顶部'),
  drag: t('Drag to rotate', '拖动旋转'),
  spin: t('Auto-rotate', '自动旋转'),
  pause: t('Pause', '暂停旋转'),
  reset: t('Reset view', '复位'),
  split: t('Separate parts', '拆分模型'),
  join: t('Reassemble', '组合模型'),
  expand: t('Enlarge model', '放大查看模型'),
  shrink: t('Show project', '返回项目'),
  close: t('Close', '关闭'),
  zoom: t('Zoom in', '拉近'),
  unzoom: t('Zoom out', '拉远'),
  loading: t('Loading 3D model…', '正在载入三维模型…'),
  still: t(
    'Showing the studio render. Interactive 3D is unavailable.',
    '当前显示渲染图，此环境无法加载交互模型。',
  ),
  model: t('Illustrative 3D model', '三维概念模型'),
  menu: t('Menu', '菜单'),
  grid: t('Grid view', '图册视图'),
  list: t('List view', '列表视图'),
  copy: t('Copy GitHub profile link', '复制 GitHub 主页链接'),
  copied: t('Link copied', '链接已复制'),
  rotateHelp: t(
    'Drag or use the arrow keys to rotate. Press Home to reset.',
    '拖动或按方向键旋转，按 Home 键复位。',
  ),
});

function folio() {
  return [
    {
      id: 'bitif',
      mesh: 'brain',
      name: 'BiTIF',
      tint: '#e3b394',
      size: 1.04,
      subtitle: t('3D brain tumour segmentation', '三维脑肿瘤分割'),
      object: t('A brain sculpted from layers of ivory paper', '层叠米白纸张制作的脑部雕塑'),
      role: t('Co-author · Medical imaging', '共同作者 · 医学影像'),
      title: t('Where does the tumour end?', '肿瘤的边界在哪里？'),
      text: t(
        'Two readers can agree that a tumour is present and still draw different boundaries. Our 3D network combines MRI scans with clinical data to outline tumour regions and classify each case.',
        '即使都看到了肿瘤，两个人画出的边界也可能不同。我们的三维网络结合 MRI 和临床信息，勾画肿瘤区域，同时对病例进行分类。',
      ),
      result: t(
        'BiTIF achieved a mean Dice score of <b>88.2%</b> across three regions on BraTS, ranking first among 23 methods in our comparison.',
        '在 BraTS 数据集上，BiTIF 的三个区域平均 Dice 得分为 <b>88.2%</b>，在研究比较的 23 种方法中排名第一。',
      ),
      note: t(
        'Five-fold cross-validation. Manuscript under resubmission.',
        '五折交叉验证。论文正在重新投稿。',
      ),
      activity: t('How much do the outlines overlap?', '两个轮廓有多重合？'),
    },
    {
      id: 'bimassflow',
      mesh: 'scanner',
      name: 'BiMassFlow',
      tint: '#b3bfa1',
      size: 0.9,
      subtitle: t('Generative brain MRI', '脑部 MRI 合成'),
      object: t('White MRI scanner with a sliding sage-green table', '白色磁共振扫描仪与浅绿色滑动检查床'),
      role: t('Research assistant · Generative AI', '研究助理 · 生成式 AI'),
      title: t('How might a tumour change over time?', '肿瘤随时间怎样变化？'),
      text: t(
        'A scan captures one moment. For BiMassFlow, I work on synthesising brain MRI and modelling how a growing tumour could displace the tissue around it.',
        '一张扫描图像只记录一个时刻。在 BiMassFlow 中，我研究脑部 MRI 合成，以及肿瘤生长可能造成的周围组织位移。',
      ),
      result: t(
        'I wrote the <b>PyTorch training and evaluation code</b> for our rectified-flow model. The project is ongoing at the Shenzhen Research Institute of Big Data.',
        '我为团队的 rectified flow 模型编写了 <b>PyTorch 训练和评估代码</b>。这项研究正在深圳市大数据研究院进行。',
      ),
      note: t(
        'The drawing below illustrates displacement using synthetic contours.',
        '下图用合成轮廓演示位移，未使用研究数据。',
      ),
      activity: t('Move a patch of tissue', '观察局部轮廓的位移'),
    },
    {
      id: 'scope',
      mesh: 'scope',
      name: 'Hands-Free Scope',
      tint: '#ecd49c',
      size: 1.06,
      subtitle: t('Gaze and muscle control', '眼动与肌电控制'),
      object: t(
        'A metal laparoscope with a ribbed focus ring and optical coupler',
        '带调焦环与光学接头的金属腹腔镜',
      ),
      role: t('Team leader · Embedded systems', '团队负责人 · 嵌入式系统'),
      title: t('Steer a camera with both hands busy.', '双手都在操作时，怎样移动镜头？'),
      text: t(
        'I led the system design and wrote the ESP32-S3 firmware. A webcam follows gaze, an eye signal helps confirm direction, and a little-finger muscle signal moves the simulated scope in or out.',
        '我负责系统设计和 ESP32-S3 固件。摄像头跟踪视线，眼电辅助确认方向，小指肌电控制模拟腹腔镜的进退。',
      ),
      result: t(
        'In one simulation, an operator aligned <b>four targets in 67 seconds</b>. We separately compared EEG decoders offline on public recordings from 82 people.',
        '一次模拟演示中，一名操作者用 <b>67 秒对准四个目标</b>。我们还在 82 人的公开记录上单独进行了脑电解码器的离线对比。',
      ),
      note: t(
        'The throughput figures below come from that separate offline test.',
        '下方信息传输率来自独立的离线测试。',
      ),
      activity: t('Compare EEG decoders', '对比脑电解码方法'),
    },
    {
      id: 'ecg',
      mesh: 'ecg',
      name: t('ECG analysis', '心电分析'),
      tint: '#a9c0bc',
      size: 1.05,
      subtitle: t('Acquisition and rhythm classification', '心电采集与心律分类'),
      object: t('A handheld ECG recorder with two electrode leads', '配有两根电极导线的便携心电仪'),
      role: t('Independent project · Biosignals', '个人项目 · 生理信号'),
      title: t('From an electrode to a heartbeat.', '从电极到每一次心跳。'),
      text: t(
        'I built an ECG acquisition chain on an ESP32 and implemented filters in Python, MATLAB and C. A random forest using heart rate variability detected atrial fibrillation with <b>96.7% sensitivity and specificity</b> on MIT-BIH AF.',
        '我用 ESP32 搭建心电采集链路，在 Python、MATLAB 和 C 中实现滤波。基于心率变异性的随机森林在 MIT-BIH AF 上检测房颤，<b>灵敏度和特异度均为 96.7%</b>。',
      ),
      result: t(
        'In a separate rhythm classification test, the mean F1 across three classes was <b>0.829</b> on 853 held-out PhysioNet/CinC 2017 recordings.',
        '另一项心律分类测试使用 PhysioNet/CinC 2017 中的 853 条留出记录，三类平均 F1 为 <b>0.829</b>。',
      ),
      note: t(
        'F1 scores from the saved confusion matrix, excluding the noise class.',
        '以下 F1 由保存的混淆矩阵复算，排除噪声类。',
      ),
      activity: t('Compare rhythms on PhysioNet', '比较 PhysioNet 各类心律的 F1'),
    },
    {
      id: 'sidon',
      mesh: 'sidon',
      name: t('Sidon sets', 'Sidon 集'),
      tint: '#e9d3b4',
      size: 1.14,
      subtitle: t('Formal proof in Lean 4', 'Lean 4 形式化证明'),
      object: t(
        'A brass ruler with four pins and six arcs of different lengths',
        '标有四个点和六条不等长弧线的黄铜尺',
      ),
      role: t('Contributor · Goldbach Research', '开源贡献者 · Goldbach Research'),
      title: t('How far can a set grow?', '什么时候能再加一个数？'),
      text: t(
        'Place four pins on a ruler. If every pair spans a different distance, their positions form a Sidon set. The challenge is to add another pin without repeating a distance.',
        '在尺子上放四枚钉子。如果每一对钉子之间的距离都不同，这些位置就组成了 Sidon 集。再加一枚钉子，还能让所有距离都不同吗？',
      ),
      result: t(
        'I proved an extension lemma in <b>Lean 4</b> that identifies when two sets admit the same additions within a window. The proof passed the project’s kernel check.',
        '我用 <b>Lean 4</b> 证明了一条扩展引理，给出两组集合在窗口内允许相同扩展的条件。证明通过了项目的内核检查。',
      ),
      note: t(
        'This lemma is one step related to Erdős problem 1191. The full problem remains outside the claim.',
        '这条引理只涉及 Erdős 第 1191 题的一个步骤，完整问题尚未由此解决。',
      ),
      activity: t('Choose a fourth pin for {1, 2, 5}', '给 {1, 2, 5} 选择第四个点'),
    },
    {
      id: 'pilltrack',
      mesh: 'pill',
      name: 'PillTrack',
      tint: '#c3c8a4',
      size: 0.88,
      subtitle: t('Medication tracking app', '用药记录应用'),
      object: t(
        'An amber bottle with a paper PillTrack label and two capsules',
        '带有纸质标签的琥珀色药瓶与两粒胶囊',
      ),
      role: t('Independent project · App design', '独立项目 · 应用设计'),
      title: t('Did I log it already?', '今天已经记过了吗？'),
      text: t(
        'PillTrack is my independent medication-tracking app. The idea is simple. When a routine repeats every day, a written record is easier to check than a memory.',
        'PillTrack 是我独立开发的用药记录应用。每天重复同一件事，很容易把昨天的记忆当成今天的。留下一条记录，就能随时回头核对。',
      ),
      result: t(
        'Try the example log below. Select a day to mark an entry, then select it again to undo.',
        '试试下方示例。点选日期标记一条记录，再点一次即可撤销。',
      ),
      note: t(
        'A concept sketch for this page. The entries are temporary and stay in this tab.',
        '网页交互示意。示例记录仅临时保留在此标签页内。',
      ),
      activity: t('A week of sample entries', '一周记录示例'),
    },
  ];
}

function highlights() {
  return [
    ['bitif', '88.2%', t('Mean Dice', '平均 Dice 得分'), t('Brain tumour segmentation', '脑肿瘤分割')],
    [
      'scope',
      '34.2 <i>bits/min</i>',
      t('EEG decoding rate', '脑电解码速率'),
      t('Offline TDCA test', 'TDCA 离线测试'),
    ],
    ['ecg', '96.7%', t('Sensitivity & specificity', '房颤灵敏度与特异度'), 'MIT-BIH AF'],
    [
      'scope',
      '67 <i>s</i>',
      t('Four targets aligned', '对准四个目标'),
      t('Scope simulation', '免手持腹腔镜模拟'),
    ],
  ];
}
function career() {
  return [
    [
      'bimassflow',
      t('Jul 2026 – Present', '2026 年 7 月至今'),
      t('Shenzhen Research Institute of Big Data', '深圳市大数据研究院'),
      t('Research assistant, generative models for brain MRI', '研究助理，脑部 MRI 生成模型'),
    ],
    [
      'bitif',
      t('Jan 2026 – Present', '2026 年 1 月至今'),
      t('Prof. Shixiong Chen’s group, CUHK-Shenzhen', '香港中文大学（深圳）Shixiong Chen 教授课题组'),
      t('Undergraduate research assistant, 3D segmentation', '本科研究助理，三维分割'),
    ],
  ];
}
function biography() {
  return [
    [
      t('Education', '教育'),
      t(
        'B.Eng. in Biomedical Engineering, The Chinese University of Hong Kong, Shenzhen · Expected June 2027',
        '香港中文大学（深圳）生物医学工程学士，预计 2027 年 6 月毕业',
      ),
    ],
    [
      t('Award', '奖项'),
      t('Bowen Scholarship · CUHK-Shenzhen, 2024', '博文奖学金 · 香港中文大学（深圳），2024'),
    ],
    [
      t('Languages', '语言'),
      t('Mandarin (native) · English (fluent, IELTS 7.0)', '普通话（母语） · 英语（流利，雅思 7.0）'),
    ],
  ];
}
// Ordered along the path a signal takes, from the sensor to the decision.
function skills() {
  return [
    [
      'hardware',
      t('Hardware', '硬件'),
      t(
        'ESP32 and ESP32-S3, analog front ends, Wi-Fi UDP and USB streaming',
        'ESP32 与 ESP32-S3、模拟前端、Wi-Fi UDP 和 USB 数据流',
      ),
    ],
    [
      'signals',
      t('Signals', '信号'),
      t(
        'EEG, EMG, EOG, ECG, fNIRS, PPG and HRV, SSVEP decoding and filter design',
        '脑电、肌电、眼电、心电、近红外光谱、脉搏波、心率变异性、SSVEP 解码与滤波器设计',
      ),
    ],
    [
      'imaging',
      t('Imaging', '影像'),
      t(
        '3D segmentation and classification, multimodal fusion, rectified flow',
        '三维分割与分类、多模态融合、整流流模型',
      ),
    ],
    [
      'code',
      t('Code', '编程'),
      'Python · PyTorch · MONAI · scikit-learn · MATLAB · C · Java · Lean 4 · LaTeX',
    ],
    [
      'agents',
      t('AI agents', '智能体'),
      t(
        'Multi-agent software development with Claude Code and Codex',
        '用 Claude Code 和 Codex 协作开发软件',
      ),
    ],
  ];
}
