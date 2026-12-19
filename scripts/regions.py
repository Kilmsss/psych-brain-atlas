"""Bilingual index for the nonempty intracranial labels in hncma-atlas.nrrd.

IDs here are the atlas' own numbers, NOT a FreeSurfer or MNI lookup table.
Group and lobe are separate: e.g. a cingulate region belongs to the limbic
system in the index, and is also affected by the cortical opacity slider.
"""
REGIONS = {}


def add(ids, group, section, zh, en, abbr, note, lobe=""):
    sides = zip(("L", "R"), ids) if isinstance(ids, tuple) else [("M", ids)]
    for side, label in sides:
        assert label not in REGIONS
        REGIONS[label] = dict(group=group, section=section, side=side, zh=zh,
                              en=en, abbr=abbr, note=note, lobe=lobe)


def cortex(offset, lobe, zh, en, abbr, note):
    group = "limbic" if lobe == "边缘叶" else "cortex"
    add((1000 + offset, 2000 + offset), group, lobe, zh, en, abbr, note, lobe)


cortex(32, "额叶", "额极", "Frontal pole", "FP", "额叶最前端。参与长程计划、在多个目标之间切换及对自身思维的监控。")
cortex(28, "额叶", "额上回", "Superior frontal gyrus", "SFG", "位于额上沟上方并延至内侧面。前部涉及认知控制，内侧后部邻近辅助运动区。")
cortex(27, "额叶", "额中回前部", "Rostral middle frontal gyrus", "rMFG", "在额上沟与额下沟之间靠前。部分区域参与工作记忆和规划，并不等同于整个背外侧前额叶。")
cortex(3, "额叶", "额中回后部", "Caudal middle frontal gyrus", "cMFG", "额中回靠中央前沟的一段，涉及注意定向、动作准备及执行控制。")
cortex(18, "额叶", "额下回盖部", "Pars opercularis", "IFGop", "额下回后部，覆盖部分岛叶。优势半球常参与言语运动加工；右侧也参与反应抑制。")
cortex(20, "额叶", "额下回三角部", "Pars triangularis", "IFGtri", "位于额下回盖部前方，夹在外侧沟分支之间。参与语言和语义选择。")
cortex(19, "额叶", "额下回眶部", "Pars orbitalis", "IFGorb", "额下回前下方，邻近眶面。参与语义提取、情绪与价值加工。")
cortex(12, "额叶", "外侧眶回", "Lateral orbital gyrus", "lOFC", "额叶眶面外侧，属于眶额皮层的一部分。与结果评估、奖惩变化和行为调整有关。")
cortex(14, "额叶", "直回", "Gyrus rectus", "GR", "位于额叶眶面最内侧、嗅沟内侧。是辨认内侧眶额皮层与腹内侧前额叶的重要地标。")
cortex(24, "额叶", "中央前回", "Precentral gyrus", "M1 PrCG", "紧邻中央沟前方，包含初级运动皮层。运动躯体定位大体从内侧下肢延伸到外侧面部。")
cortex(17, "额叶", "中央旁小叶", "Paracentral lobule", "PCL", "绕中央沟上端向半球内侧延伸，跨额叶和顶叶。前后部参与对侧下肢运动与感觉。")
cortex(22, "顶叶", "中央后回", "Postcentral gyrus", "S1 PoCG", "在中央沟后方，包含初级躯体感觉皮层。加工触觉及本体感觉，具有躯体定位。")
cortex(29, "顶叶", "顶上小叶", "Superior parietal lobule", "SPL", "位于顶内沟上方。参与空间注意、物体定位及视觉引导的动作。")
cortex(8, "顶叶", "顶下小叶后部", "Inferior parietal lobule", "IPL AG", "位于顶内沟下方。本图谱将缘上回单独标出；此区主要对应较后的角回邻域，参与多模态整合。")
cortex(31, "顶叶", "缘上回", "Supramarginal gyrus", "SMG", "环绕外侧沟后端，属于顶下小叶。参与音韵加工、注意转移和动作表征。")
cortex(25, "顶叶", "楔前叶", "Precuneus", "PCu", "内侧顶叶，位于楔叶前方和后扣带回上方。涉及情景记忆、空间想象和自我相关加工。")
cortex(33, "颞叶", "颞极", "Temporal pole", "TP", "颞叶前端，邻近眶额区和杏仁核。与人物知识、社会情绪和语义加工相关。")
cortex(30, "颞叶", "颞上回", "Superior temporal gyrus", "STG", "沿外侧沟下方走行，涉及声音和语言加工。后部参与理解听觉语言信息。")
cortex(34, "颞叶", "颞横回", "Transverse temporal gyrus", "HG Heschl", "又称赫施尔回，位于外侧沟深部的颞叶上面，包含初级听觉皮层。")
cortex(1, "颞叶", "颞上沟沟岸", "Banks of superior temporal sulcus", "banksSTS", "颞上沟两侧皮层，介于颞上回与颞中回之间。与视听整合、社会线索加工相关。")
cortex(15, "颞叶", "颞中回", "Middle temporal gyrus", "MTG", "颞上沟下方的外侧颞叶皮层，参与语义、事件和语言理解。")
cortex(9, "颞叶", "颞下回", "Inferior temporal gyrus", "ITG", "位于颞叶外侧下缘，是视觉腹侧通路的一部分，涉及物体和形状辨认。")
cortex(7, "颞叶", "梭状回", "Fusiform gyrus", "FG", "横跨腹侧颞枕部，位于侧副沟与枕颞沟之间。涉及面孔、文字、物体等复杂视觉加工。")
cortex(11, "枕叶", "枕外侧回", "Lateral occipital gyrus", "LOG", "位于枕叶外侧，参与视觉形状分析与物体识别。")
cortex(5, "枕叶", "楔叶", "Cuneus", "Cun", "位于枕叶内侧面，距状沟上方与顶枕沟后方。与对侧下方视野的视觉加工有关。")
cortex(13, "枕叶", "舌回", "Lingual gyrus", "LG", "距状沟下方的枕颞内侧面结构，参与对侧上方视野和视觉模式加工。")
cortex(21, "枕叶", "距状沟周围视觉皮层", "Pericalcarine visual cortex", "V1", "沿枕叶内侧距状沟分布，邻近初级视觉皮层。图谱边界不代表精确的功能性视野分区。")
cortex(0, "岛叶", "岛叶", "Insula", "INS IC", "隐藏在外侧沟内。后部偏向感觉与内感受加工，前部参与主观感受、显著性评估及网络协调。")
cortex(35, "岛叶", "岛阈", "Limen insulae", "LI", "位于岛叶前下缘，是外侧沟深部通向颞叶前内侧的解剖地标。")
cortex(26, "边缘叶", "前扣带回吻侧部", "Rostral anterior cingulate gyrus", "rACC", "绕胼胝体膝部前方分布，参与情绪、价值和自主反应调节。")
cortex(2, "边缘叶", "前扣带回尾侧部", "Caudal anterior cingulate gyrus", "cACC dACC", "较靠后、靠背侧的前扣带区域。常与冲突监测、努力分配、疼痛及显著性加工联系起来。")
cortex(23, "边缘叶", "后扣带回", "Posterior cingulate gyrus", "PCC", "位于胼胝体体部后段和压部上方，邻近楔前叶，是默认模式网络的代表区域。")
cortex(10, "边缘叶", "扣带回峡", "Isthmus of cingulate gyrus", "isthmus", "在胼胝体压部后下方由扣带回过渡至海马旁回，连接两处内侧皮层。")
cortex(16, "边缘叶", "海马旁回", "Parahippocampal gyrus", "PHG", "位于内侧颞叶下表面，邻近海马。与情景、空间背景及记忆编码相关。")
cortex(6, "边缘叶", "环回", "Gyrus ambiens", "GA", "海马旁回前内侧、钩附近的小回。原图谱称 ambiens gyrus，邻近内嗅皮层。")


def basal(ids, zh, en, abbr, note):
    add(ids, "basal", "基底节及邻近结构", zh, en, abbr, note)


basal((11, 50), "尾状核", "Caudate nucleus", "Cd CN", "沿侧脑室呈弯曲走行，头部邻近额角。属背侧纹状体，前部常参与结果预期与目标导向选择。")
basal((12, 51), "壳核", "Putamen", "Pu Put", "又称壳、豆状核外侧部。位于苍白球外侧，与尾状核共同构成背侧纹状体；后部与感觉运动和熟练动作有关。")
basal((26, 58), "伏隔核", "Nucleus accumbens", "NAc NAcc VS", "位于尾状核头与壳核腹侧交界。是腹侧纹状体的一部分，整合动机、奖赏线索和行动信息。")
basal((13, 52), "苍白球外侧部", "External globus pallidus", "GPe", "壳核内侧、苍白球内侧部外方。参与基底节间接通路以及与底丘脑核之间的调节。")
basal((25, 83), "苍白球内侧部", "Internal globus pallidus", "GPi", "豆状核深部，是基底节主要输出核之一，向丘脑等靶点发出抑制性投射。")
basal((391, 390), "底丘脑核", "Subthalamic nucleus", "STN", "又称丘脑底核，位于丘脑下方、黑质上方。解剖属间脑，功能上参与基底节间接与超直接通路。")
basal((3001, 3000), "屏状核", "Claustrum", "Cl", "位于外囊与最外囊之间、岛叶深面的薄层灰质。因邻近壳核列于此，功能与分类仍在研究。")


def limbic(ids, zh, en, abbr, note):
    add(ids, "limbic", "深部结构", zh, en, abbr, note)


limbic((17, 53), "海马", "Hippocampus", "HPC HC", "内侧颞叶深部，构成侧脑室颞角底部的一部分。参与情景记忆形成、空间导航及情境辨别。")
limbic((18, 54), "杏仁核", "Amygdala", "AMY AMG", "杏仁体位于海马头前上方，由多个核团组成。参与威胁与奖赏等生物学重要性学习，并非单一的恐惧中枢。")
limbic((3003, 3002), "乳头体", "Mammillary body", "MB", "下丘脑底面成对隆起，接收穹隆纤维，经乳头丘脑束联系丘脑前核，是情景记忆系统的一环。")
limbic((3007, 3005), "穹隆", "Fornix", "Fx", "海马结构的重要白质通路，沿丘脑上方弯行，联系乳头体、隔区等结构。")
limbic((100, 200), "乳头丘脑束", "Mammillothalamic tract", "MTT", "连接乳头体与丘脑前核的细小白质束，在边缘记忆环路中起中继作用。")


def dien(ids, zh, en, abbr, note, section="丘脑"):
    add(ids, "dien", section, zh, en, abbr, note)


dien((509, 508), "丘脑前核", "Anterior thalamic nucleus", "ATN", "接收乳头丘脑束，与扣带皮层相连，参与空间和情景记忆。")
dien((511, 510), "丘脑背内侧核", "Mediodorsal thalamic nucleus", "MD", "又称内侧背核，与前额叶有广泛双向联系，参与工作记忆、选择及行为灵活性。")
dien((513, 512), "丘脑中央中核", "Centromedian thalamic nucleus", "CM", "位于板内核群，联系纹状体与皮层，涉及唤醒、注意和行动选择。")
dien((515, 514), "丘脑腹前核", "Ventral anterior thalamic nucleus", "VA", "接收基底节等来源的输入，参与向前运动区及额叶传递行动相关信息。")
dien((517, 516), "丘脑腹外侧核", "Ventral lateral thalamic nucleus", "VL", "运动丘脑的一部分，接收小脑、基底节等输入，并与运动皮层相连。")
dien((519, 518), "丘脑外侧后核", "Lateral posterior thalamic nucleus", "LP", "位于丘脑后外侧，联系顶叶等联合皮层，涉及空间注意。")
dien((521, 520), "丘脑外侧背核", "Lateral dorsal thalamic nucleus", "LD", "位于丘脑背侧，与扣带回及内侧颞叶系统相关，参与空间定向。")
dien((523, 522), "丘脑腹后内侧核", "Ventral posteromedial nucleus", "VPM", "主要中继面部躯体感觉信息；其小细胞部与味觉传入有关。")
dien((525, 524), "丘脑腹后外侧核", "Ventral posterolateral nucleus", "VPL", "主要中继躯干与四肢感觉信息，经内囊投向躯体感觉皮层。")
dien((507, 506), "丘脑枕", "Pulvinar", "Pul", "丘脑后端的隆起，广泛连接视觉与联合皮层，参与注意和跨区域协调。")
dien((503, 502), "内侧膝状体", "Medial geniculate body", "MGB", "听觉丘脑中继站，接受下丘等输入，向颞叶听觉皮层投射。")
dien((505, 504), "外侧膝状体", "Lateral geniculate body", "LGB LGN", "视觉中继站，接收视束纤维，经视辐射联系枕叶初级视觉皮层。")
dien((501, 500), "丘脑内髓板", "Internal medullary lamina", "IML", "丘脑内部的白质板，分隔主要核群，其间分布板内核。")
for i, (zh, en, note) in enumerate([
    ("前上部", "Anterosuperior", "邻近视前区，是辨认下丘脑前部的地标。"),
    ("前下部", "Anteroinferior", "邻近视交叉和第三脑室前下方，与昼夜节律相关核团位置接近。"),
    ("结节上部", "Superior tuberal", "位于第三脑室旁，涉及自主、进食和能量平衡调节。"),
    ("结节下部", "Inferior tuberal", "位于第三脑室底两旁，邻近弓状核与正中隆起，是辨认垂体调控通路的地标。"),
    ("后上部", "Posterosuperior", "靠近乳头体上方及中脑交界区，与觉醒和自主调节系统相邻。"),
]):
    dien((380 + i, 385 + i), "下丘脑" + zh, en + " hypothalamus", "Hyp",
         note + "此处按解剖地标分区，并非单个核团。", "下丘脑")
dien(72, "松果体", "Pineal gland", "Pineal", "位于第三脑室后方、中脑顶盖上方，分泌褪黑素，参与昼夜节律调节。", "松果体与垂体")
dien(3008, "神经垂体漏斗", "Infundibulum of neurohypophysis", "Inf", "连接下丘脑与垂体的柄状结构。漏斗上端邻近正中隆起；两者不能视作同一结构。", "松果体与垂体")
dien(3011, "腺垂体", "Adenohypophysis", "AP", "垂体前叶为主的腺体组织，接受门脉血中下丘脑激素的调节。多巴胺对泌乳素分泌有持续抑制作用。", "松果体与垂体")
dien(3012, "神经垂体", "Neurohypophysis", "PP", "以垂体后叶为主，储存和释放由下丘脑神经元合成的抗利尿激素与催产素。", "松果体与垂体")


def stem(ids, zh, en, abbr, note):
    add(ids, "stem", "脑干与中脑核团", zh, en, abbr, note)


stem(40, "中脑", "Midbrain", "Mesencephalon", "位于间脑和脑桥之间。此标签为中脑主体；黑质、红核及上、下丘可单独选择。腹侧被盖区未独立分割。")
stem(35, "脑桥", "Pons", "Pons", "脑干中段，腹侧有连接大脑与小脑的中继系统。背侧构成第四脑室底的一部分。")
stem(61, "延髓", "Medulla oblongata", "Medulla", "上接脑桥，下续脊髓。含呼吸、循环和吞咽等相关神经网络及上行、下行通路。")
stem((66, 71), "黑质", "Substantia nigra", "SN SNc SNr", "位于中脑大脑脚背侧。致密部多巴胺神经元投向纹状体，网状部参与基底节输出；本图谱不区分两部。")
stem((79, 84), "红核", "Red nucleus", "RN", "位于中脑被盖，接受小脑和运动相关皮层输入，参与运动协调。")
stem((3021, 3020), "上丘", "Superior colliculus", "SC", "中脑顶盖上方的成对隆起，整合多种感觉线索，参与定向和眼球运动。")
stem((3023, 3022), "下丘", "Inferior colliculus", "IC", "中脑顶盖下方的听觉中继核团，经下丘臂与内侧膝状体相连。")
stem((3031, 3030), "上丘臂", "Brachium of superior colliculus", "BSC", "自上丘向外侧走行的纤维束，联系外侧膝状体邻域和视束。")
stem((3033, 3032), "下丘臂", "Brachium of inferior colliculus", "BIC", "自下丘走向内侧膝状体的纤维束，传递听觉信息。")


def white(ids, zh, en, abbr, note):
    add(ids, "white", "白质与视觉通路", zh, en, abbr, note)


white(3004, "胼胝体", "Corpus callosum", "CC", "连接左右大脑半球的主要连合纤维，在正中矢状面呈弓形，可辨认膝、体和压部。")
white(142, "前连合", "Anterior commissure", "AC", "连接两侧颞叶等区域。穿过中线的前连合是辨认纹状体前、后方位的重要解剖标志。")
white((2, 41), "大脑半球白质", "Cerebral white matter", "WM", "位于大脑皮层深面，包括投射、联络及连合纤维。该标签不表示可分离的个体纤维束。")
white((7, 46), "小脑半球白质", "Cerebellar white matter", "CWM", "分支伸向小脑叶片，切面上呈树枝状。白质深部包绕小脑深核。")
white((77, 215), "视神经", "Optic nerve", "CN II", "由视网膜神经节细胞轴突组成，在视交叉处部分交叉。本模型仅保留图谱标注的节段。")
white(85, "视交叉", "Optic chiasm", "OC", "位于下丘脑底部、垂体上方。两侧鼻侧半视网膜纤维在此交叉。")
white((78, 216), "视束", "Optic tract", "OT", "位于视交叉后方，绕大脑脚向后外侧走行，主要传递对侧视野信息至外侧膝状体。")

for ids, zh, en, abbr, note in [
    ((4, 43), "侧脑室", "Lateral ventricle", "LV", "位于大脑半球深部的脑脊液腔，经室间孔与第三脑室相通。本图谱将颞角单独列出。"),
    ((5, 44), "侧脑室颞角", "Temporal horn", "ILV", "又称下角，伸入颞叶。海马构成其底部的重要隆起。"),
    (24, "第三脑室", "Third ventricle", "3V", "位于两侧间脑之间的狭腔，侧壁主要由丘脑和下丘脑构成，向后下通中脑水管。"),
    (19, "中脑水管", "Cerebral aqueduct", "Aq", "贯穿中脑的细管，连接第三和第四脑室，周围为导水管周围灰质。"),
    (15, "第四脑室", "Fourth ventricle", "4V", "位于脑桥和上段延髓背面与小脑之间。脑脊液经正中孔和外侧孔进入蛛网膜下腔。"),
    (96, "透明隔", "Septum pellucidum", "SP", "位于胼胝体与穹隆之间的薄膜，分隔左右侧脑室前部，本身不是脑脊液腔。"),
]:
    add(ids, "csf", "脑室与相邻结构", zh, en, abbr, note)

# Makris parcellation. The two lateral subdivisions of Crus I/II stay distinct.
for start, part, eng, lobules in [
    (300, "小脑蚓部", "Vermis", "I–II III IV V VI VIIAf VIIAt VIIB VIIIA VIIIB IX X"),
    (312, "小脑半球内侧部", "Medial hemisphere", "III IV V VI CrusI CrusII VIIB VIIIA VIIIB IX X"),
    (323, "小脑半球外侧部", "Lateral hemisphere", "V VI"),
    (327, "小脑半球外侧部", "Lateral hemisphere", "CrusI-1 CrusII-1 VIIB VIIIA VIIIB CrusI-2 CrusII-2"),
]:
    for j, item in enumerate(lobules.split()):
        idx = start + j
        label = item.replace("Crus", "脚 ") if item.startswith("Crus") else item + " 小叶"
        if idx in (300, 301, 302, 303, 312, 313, 314, 323):
            note = "位于小脑前叶。该区域主要参与姿势、肌张力和躯体运动的协调。"
        elif item == "X":
            note = "位于绒球小结叶，和前庭系统联系密切，参与平衡与眼动控制。"
        elif item.startswith(("VI", "Crus")) and not item.startswith("VIII"):
            note = "位于小脑后叶。第 VI、VII 小叶部分区域与大脑联合皮层协同，涉及运动、语言及认知加工。"
        else:
            note = "位于小脑后叶下部，参与感觉运动或前庭相关加工。小叶边界不等同于功能网络分区。"
        add((idx, idx + 34), "cerebellum", part, f"{part} {label}",
            f"{eng} · {item}", item, note)
add((371, 375), "cerebellum", "小脑深核", "齿状核", "Dentate nucleus", "DN",
    "小脑深核中最大且最靠外侧者，经小脑上脚联系丘脑等结构，参与运动及认知调节。")
add((373, 377), "cerebellum", "小脑深核", "顶核与中间核群", "Fastigial, globose and emboliform nuclei",
    "FaGE", "此标签合并顶核、球状核和栓状核。它们参与躯干姿势、平衡与肢体运动调节。")
