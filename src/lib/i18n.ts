import { atom } from "nanostores";
import { PAGES_DE, PAGES_EN, PAGES_FR, PAGES_JA, PAGES_ZH } from "./i18n-pages";
import { tc } from "./i18n-content";

export type Lang = "en" | "zh" | "fr" | "de" | "ja";

/** Display metadata. `flag` is the id used by <Flag />; `mathlive` is MathLive's own locale code. */
export const LANGS: { id: Lang; flag: "us" | "cn" | "fr" | "de" | "jp"; native: string; country: string; html: string; mathlive: string }[] = [
  { id: "en", flag: "us", native: "English", country: "United States", html: "en-US", mathlive: "en" },
  { id: "zh", flag: "cn", native: "中文", country: "中国", html: "zh-CN", mathlive: "zh-cn" },
  { id: "fr", flag: "fr", native: "Français", country: "France", html: "fr", mathlive: "fr" },
  { id: "de", flag: "de", native: "Deutsch", country: "Deutschland", html: "de", mathlive: "de" },
  { id: "ja", flag: "jp", native: "日本語", country: "日本", html: "ja", mathlive: "ja" },
];

const en = {
  // nav
  "nav.editor": "Editor",
  "nav.library": "Library",
  "nav.symbols": "Symbols",
  "nav.examples": "Examples",
  "nav.open": "Open editor",
  "nav.theme": "Toggle dark mode",
  "lang.label": "Language",
  // toolbar
  "editor.loading": "Loading editor…",
  "editor.titlePh": "Untitled equation",
  "editor.titleAria": "Equation title",
  "editor.save": "Save",
  "editor.update": "Update",
  "editor.new": "New",
  "editor.share": "Share link",
  "editor.example": "Example",
  "editor.resetLayout": "Reset layout",
  "editor.resetLayoutTitle": "Reset pane sizes",
  "editor.saved": "Saved to library",
  "editor.shareCopied": "Share link copied",
  // panes
  "pane.code": "LaTeX code",
  "pane.copyCode": "Copy LaTeX code",
  "pane.copied": "Copied",
  "pane.visual": "Visual editor",
  "pane.output": "Rendered output",
  "pane.fixError": "Fix the error to see a preview",
  "pane.startTyping": "Start typing…",
  "macros.title": "Custom macros",
  "macros.helpBefore": "One per line:",
  "macros.helpAfter": "Applies to the preview and exports.",
  // visual editor
  "mf.aria": "Visual equation editor",
  "mf.hint.fraction": "fraction",
  "mf.hint.power": "power",
  "mf.hint.index": "index",
  "mf.hint.newline": "new line",
  "mf.keyboard": "Math keyboard",
  "mf.keyboardHide": "Hide keyboard",
  "mf.keyboardTitle": "Show or hide the on-screen math keyboard",
  "mf.tools": "Editing tools",
  // drawer
  "drawer.insert": "Insert",
  "drawer.fraction": "Fraction",
  "drawer.root": "Root",
  "drawer.matrix": "Matrix",
  "drawer.cases": "Cases",
  "drawer.aligned": "Aligned",
  "drawer.rows": "Rows & columns",
  "drawer.rowAbove": "Row above",
  "drawer.rowBelow": "Row below",
  "drawer.colLeft": "Column left",
  "drawer.colRight": "Column right",
  "drawer.delRow": "Delete row",
  "drawer.delCol": "Delete column",
  "drawer.rowsHint": "Put the cursor inside a matrix or multi-line block",
  "drawer.mode": "Mode",
  "drawer.modeMath": "Math",
  "drawer.modeText": "Text",
  "drawer.modeLatex": "LaTeX",
  "drawer.color": "Color",
  "drawer.colorDefault": "Default color",
  "drawer.edit": "Edit",
  "drawer.undo": "Undo",
  "drawer.redo": "Redo",
  "drawer.selectAll": "Select all",
  "drawer.clear": "Clear",
  "drawer.matrixSize": "Matrix",
  "drawer.matrixPick": "{r} × {c} matrix",
  "drawer.matrixHint": "Hover to pick a size",
  "drawer.borders": "Brackets",
  "drawer.font": "Font style",
  "drawer.accent": "Accents",
  "drawer.decoration": "Decoration",
  "drawer.background": "Background",
  "drawer.bgNone": "No background",
  "drawer.cut": "Cut",
  "drawer.copy": "Copy",
  "drawer.paste": "Paste",
  "align.title": "Alignment",
  "align.toggle": "Align",
  "align.on": "on",
  "align.off": "off",
  "align.toggleTitle": "Equation alignment: on lets you align lines (left, right, centre, at =); off writes plain centred lines",
  "align.left": "Align left",
  "align.center": "Center",
  "align.right": "Align right",
  "align.relation": "Line up the = signs",
  "align.spacing": "Line spacing",
  "align.gapNormal": "Normal line spacing",
  "align.gapRelaxed": "Relaxed line spacing",
  "align.gapLoose": "Wide line spacing",
  "align.brace": "System",
  "align.braceTitle": "Group the lines with a { brace (system of equations)",
  "align.hintSingle": "Press ↵ in the editor to start a new line; new lines use this alignment.",
  "align.hintMulti": "Applies to every line. Press ↵ to add another line.",
  "copy.more": "More copy formats",
  // palette
  "pal.aria": "Symbol palette",
  "pal.searchPh": "Search: pi, integral, matrix…",
  "pal.searchAria": "Search symbols",
  "pal.recent": "Recent",
  "pal.count": "{n} symbols · click to insert",
  "pal.none": "No symbols found.",
  "pal.insert": "Insert {name}",
  // copy menu
  "copy.latex": "Copy LaTeX",
  "copy.as": "Copy as",
  "copy.copied": "Copied {label}",
  "copy.failed": "Copy failed",
  "copy.rawCode": "raw code",
  "copy.forText": "for text",
  "copy.block": "block",
  "copy.latexDisplay": "LaTeX display",
  "copy.word": "paste into Word",
  "copy.katex": "KaTeX markup",
  "copy.image": "Image",
  "copy.scale": "Scale",
  "copy.background": "Background",
  "copy.bgNone": "None",
  "copy.bgWhite": "White",
  "copy.color": "Color",
  "copy.png": "Copy PNG",
  "copy.copiedPng": "Copied PNG",
  "copy.exported": "Exported",
  "copy.exportFailed": "Export failed",
  // symbol groups
  "g.recent": "Recent",
  "g.structures": "Structures",
  "g.operators": "Operators & calculus",
  "g.greek": "Greek letters",
  "g.relations": "Relations & logic",
  "g.arrows": "Arrows",
  "g.accents": "Accents & fonts",
  "g.functions": "Functions",
  "g.builders": "Builders",
  "g.chemistry": "Chemistry",
  "g.calculus": "Calculus",
  "g.bigops": "Big operators",
  "g.delimiters": "Delimiters",
  "g.sets": "Sets & numbers",
  "g.comparison": "Comparison",
  "g.misc": "Misc symbols",
  "g.spacing": "Spacing",
  "g.fonts": "Fonts & style",
  "g.layouts": "Layouts",
  "g.linear": "Linear algebra",
  "g.probability": "Probability",
  "g.physics": "Physics",
  "g.logic": "Logic & proofs",
  "g.geometry": "Geometry",
  "g.numbers": "Number theory",
  "g.cs": "Computer science",
  "g.units": "Units & text",
  ...PAGES_EN,
};

export type Key = keyof typeof en;
/** Other languages may omit keys; translate() falls back to English. */
type Dict = Partial<Record<Key, string>>;

const zh: Dict = {
  "nav.editor": "编辑器", "nav.library": "公式库", "nav.symbols": "符号", "nav.examples": "示例", "nav.open": "打开编辑器", "nav.theme": "切换深色模式",
  "lang.label": "语言",
  "editor.loading": "正在加载编辑器…", "editor.titlePh": "未命名公式", "editor.titleAria": "公式标题", "editor.save": "保存", "editor.update": "更新",
  "editor.new": "新建", "editor.share": "分享链接", "editor.example": "示例", "editor.resetLayout": "重置布局", "editor.resetLayoutTitle": "重置面板大小",
  "editor.saved": "已保存到公式库", "editor.shareCopied": "分享链接已复制",
  "pane.code": "LaTeX 代码", "pane.copyCode": "复制 LaTeX 代码", "pane.copied": "已复制", "pane.visual": "可视化编辑器", "pane.output": "渲染结果",
  "pane.fixError": "修正错误后即可预览", "pane.startTyping": "开始输入…",
  "macros.title": "自定义宏", "macros.helpBefore": "每行一个：", "macros.helpAfter": "作用于预览和导出。",
  "mf.aria": "可视化公式编辑器", "mf.hint.fraction": "分数", "mf.hint.power": "上标", "mf.hint.index": "下标", "mf.hint.newline": "换行",
  "mf.keyboard": "数学键盘", "mf.keyboardHide": "隐藏键盘", "mf.keyboardTitle": "显示或隐藏屏幕数学键盘", "mf.tools": "编辑工具",
  "drawer.insert": "插入", "drawer.fraction": "分数", "drawer.root": "根号", "drawer.matrix": "矩阵", "drawer.cases": "分段", "drawer.aligned": "对齐",
  "drawer.rows": "行与列", "drawer.rowAbove": "上方插入行", "drawer.rowBelow": "下方插入行", "drawer.colLeft": "左侧插入列", "drawer.colRight": "右侧插入列",
  "drawer.delRow": "删除行", "drawer.delCol": "删除列", "drawer.rowsHint": "请将光标放在矩阵或多行块内",
  "drawer.mode": "模式", "drawer.modeMath": "数学", "drawer.modeText": "文本", "drawer.modeLatex": "LaTeX",
  "drawer.color": "颜色", "drawer.colorDefault": "默认颜色",
  "drawer.edit": "编辑", "drawer.undo": "撤销", "drawer.redo": "重做", "drawer.selectAll": "全选", "drawer.clear": "清空",
  "drawer.matrixSize": "矩阵", "drawer.matrixPick": "{r} × {c} 矩阵", "drawer.matrixHint": "悬停选择大小", "drawer.borders": "括号", "drawer.font": "字体样式", "drawer.accent": "重音符号", "drawer.decoration": "装饰", "drawer.background": "背景色", "drawer.bgNone": "无背景", "drawer.cut": "剪切", "drawer.copy": "复制", "drawer.paste": "粘贴", "align.title": "对齐", "align.left": "左对齐", "align.center": "居中", "align.right": "右对齐", "align.relation": "等号对齐", "align.spacing": "行距", "align.gapNormal": "标准行距", "align.gapRelaxed": "宽松行距", "align.gapLoose": "加宽行距", "align.brace": "方程组", "align.braceTitle": "用 { 括号把各行组合起来（方程组）", "align.hintSingle": "在编辑器中按 ↵ 换行；新行将使用此对齐方式。", "align.hintMulti": "应用于每一行。按 ↵ 再添加一行。", "copy.more": "更多复制格式",
  "pal.aria": "符号面板", "pal.searchPh": "搜索：pi、积分、矩阵…", "pal.searchAria": "搜索符号", "pal.recent": "最近使用",
  "pal.count": "{n} 个符号 · 点击插入", "pal.none": "未找到符号。", "pal.insert": "插入 {name}",
  "copy.latex": "复制 LaTeX", "copy.as": "复制为", "copy.copied": "已复制 {label}", "copy.failed": "复制失败",
  "copy.rawCode": "源代码", "copy.forText": "行内", "copy.block": "独立块", "copy.latexDisplay": "LaTeX 显示", "copy.word": "粘贴到 Word", "copy.katex": "KaTeX 标记",
  "copy.image": "图片", "copy.scale": "缩放", "copy.background": "背景", "copy.bgNone": "无", "copy.bgWhite": "白色", "copy.color": "颜色",
  "copy.png": "复制 PNG", "copy.copiedPng": "已复制 PNG", "copy.exported": "已导出", "copy.exportFailed": "导出失败",
  "g.recent": "最近使用", "g.structures": "结构", "g.operators": "运算与微积分", "g.greek": "希腊字母", "g.relations": "关系与逻辑", "g.arrows": "箭头",
  "g.accents": "重音与字体", "g.functions": "函数", "g.builders": "构造器", "g.chemistry": "化学", "g.calculus": "微积分", "g.bigops": "大型运算符",
  "g.delimiters": "定界符", "g.sets": "集合与数", "g.comparison": "比较", "g.misc": "其他符号", "g.spacing": "间距", "g.fonts": "字体与样式",
  "g.layouts": "排版", "g.linear": "线性代数", "g.probability": "概率", "g.physics": "物理", "g.logic": "逻辑与证明", "g.geometry": "几何",
  "g.numbers": "数论", "g.cs": "计算机科学", "g.units": "单位与文本",
};

const fr: Dict = {
  "nav.editor": "Éditeur", "nav.library": "Bibliothèque", "nav.symbols": "Symboles", "nav.examples": "Exemples", "nav.open": "Ouvrir l’éditeur", "nav.theme": "Basculer le mode sombre",
  "lang.label": "Langue",
  "editor.loading": "Chargement de l’éditeur…", "editor.titlePh": "Équation sans titre", "editor.titleAria": "Titre de l’équation", "editor.save": "Enregistrer", "editor.update": "Mettre à jour",
  "editor.new": "Nouveau", "editor.share": "Lien de partage", "editor.example": "Exemple", "editor.resetLayout": "Réinitialiser", "editor.resetLayoutTitle": "Réinitialiser la taille des panneaux",
  "editor.saved": "Enregistré dans la bibliothèque", "editor.shareCopied": "Lien de partage copié",
  "pane.code": "Code LaTeX", "pane.copyCode": "Copier le code LaTeX", "pane.copied": "Copié", "pane.visual": "Éditeur visuel", "pane.output": "Rendu",
  "pane.fixError": "Corrigez l’erreur pour voir l’aperçu", "pane.startTyping": "Commencez à écrire…",
  "macros.title": "Macros personnalisées", "macros.helpBefore": "Une par ligne :", "macros.helpAfter": "S’applique à l’aperçu et aux exports.",
  "mf.aria": "Éditeur d’équation visuel", "mf.hint.fraction": "fraction", "mf.hint.power": "puissance", "mf.hint.index": "indice", "mf.hint.newline": "nouvelle ligne",
  "mf.keyboard": "Clavier math", "mf.keyboardHide": "Masquer le clavier", "mf.keyboardTitle": "Afficher ou masquer le clavier mathématique", "mf.tools": "Outils d’édition",
  "drawer.insert": "Insérer", "drawer.fraction": "Fraction", "drawer.root": "Racine", "drawer.matrix": "Matrice", "drawer.cases": "Cas", "drawer.aligned": "Aligné",
  "drawer.rows": "Lignes et colonnes", "drawer.rowAbove": "Ligne au-dessus", "drawer.rowBelow": "Ligne en dessous", "drawer.colLeft": "Colonne à gauche", "drawer.colRight": "Colonne à droite",
  "drawer.delRow": "Supprimer la ligne", "drawer.delCol": "Supprimer la colonne", "drawer.rowsHint": "Placez le curseur dans une matrice ou un bloc multiligne",
  "drawer.mode": "Mode", "drawer.modeMath": "Maths", "drawer.modeText": "Texte", "drawer.modeLatex": "LaTeX",
  "drawer.color": "Couleur", "drawer.colorDefault": "Couleur par défaut",
  "drawer.edit": "Édition", "drawer.undo": "Annuler", "drawer.redo": "Rétablir", "drawer.selectAll": "Tout sélectionner", "drawer.clear": "Effacer",
  "drawer.matrixSize": "Matrice", "drawer.matrixPick": "Matrice {r} × {c}", "drawer.matrixHint": "Survolez pour choisir la taille", "drawer.borders": "Délimiteurs", "drawer.font": "Style de police", "drawer.accent": "Accents", "drawer.decoration": "Décoration", "drawer.background": "Arrière-plan", "drawer.bgNone": "Sans arrière-plan", "drawer.cut": "Couper", "drawer.copy": "Copier", "drawer.paste": "Coller", "align.title": "Alignement", "align.left": "Aligner à gauche", "align.center": "Centrer", "align.right": "Aligner à droite", "align.relation": "Aligner les signes =", "align.spacing": "Interligne", "align.gapNormal": "Interligne normal", "align.gapRelaxed": "Interligne aéré", "align.gapLoose": "Interligne large", "align.brace": "Système", "align.braceTitle": "Regrouper les lignes avec une accolade { (système d’équations)", "align.hintSingle": "Appuyez sur ↵ dans l’éditeur pour aller à la ligne ; les nouvelles lignes suivent cet alignement.", "align.hintMulti": "S’applique à toutes les lignes. Appuyez sur ↵ pour ajouter une ligne.", "copy.more": "Autres formats",
  "pal.aria": "Palette de symboles", "pal.searchPh": "Rechercher : pi, intégrale, matrice…", "pal.searchAria": "Rechercher des symboles", "pal.recent": "Récents",
  "pal.count": "{n} symboles · cliquez pour insérer", "pal.none": "Aucun symbole trouvé.", "pal.insert": "Insérer {name}",
  "copy.latex": "Copier LaTeX", "copy.as": "Copier en", "copy.copied": "{label} copié", "copy.failed": "Échec de la copie",
  "copy.rawCode": "code brut", "copy.forText": "dans le texte", "copy.block": "bloc", "copy.latexDisplay": "affichage LaTeX", "copy.word": "coller dans Word", "copy.katex": "balisage KaTeX",
  "copy.image": "Image", "copy.scale": "Échelle", "copy.background": "Fond", "copy.bgNone": "Aucun", "copy.bgWhite": "Blanc", "copy.color": "Couleur",
  "copy.png": "Copier PNG", "copy.copiedPng": "PNG copié", "copy.exported": "Exporté", "copy.exportFailed": "Échec de l’export",
  "g.recent": "Récents", "g.structures": "Structures", "g.operators": "Opérateurs et calcul", "g.greek": "Lettres grecques", "g.relations": "Relations et logique", "g.arrows": "Flèches",
  "g.accents": "Accents et polices", "g.functions": "Fonctions", "g.builders": "Constructeurs", "g.chemistry": "Chimie", "g.calculus": "Analyse", "g.bigops": "Grands opérateurs",
  "g.delimiters": "Délimiteurs", "g.sets": "Ensembles et nombres", "g.comparison": "Comparaison", "g.misc": "Symboles divers", "g.spacing": "Espacement", "g.fonts": "Polices et style",
  "g.layouts": "Mises en page", "g.linear": "Algèbre linéaire", "g.probability": "Probabilités", "g.physics": "Physique", "g.logic": "Logique et preuves", "g.geometry": "Géométrie",
  "g.numbers": "Théorie des nombres", "g.cs": "Informatique", "g.units": "Unités et texte",
};

const de: Dict = {
  "nav.editor": "Editor", "nav.library": "Bibliothek", "nav.symbols": "Symbole", "nav.examples": "Beispiele", "nav.open": "Editor öffnen", "nav.theme": "Dunkelmodus umschalten",
  "lang.label": "Sprache",
  "editor.loading": "Editor wird geladen…", "editor.titlePh": "Unbenannte Gleichung", "editor.titleAria": "Titel der Gleichung", "editor.save": "Speichern", "editor.update": "Aktualisieren",
  "editor.new": "Neu", "editor.share": "Link teilen", "editor.example": "Beispiel", "editor.resetLayout": "Layout zurücksetzen", "editor.resetLayoutTitle": "Fenstergrößen zurücksetzen",
  "editor.saved": "In der Bibliothek gespeichert", "editor.shareCopied": "Link kopiert",
  "pane.code": "LaTeX-Code", "pane.copyCode": "LaTeX-Code kopieren", "pane.copied": "Kopiert", "pane.visual": "Visueller Editor", "pane.output": "Darstellung",
  "pane.fixError": "Fehler beheben, um die Vorschau zu sehen", "pane.startTyping": "Einfach lostippen…",
  "macros.title": "Eigene Makros", "macros.helpBefore": "Eins pro Zeile:", "macros.helpAfter": "Gilt für Vorschau und Exporte.",
  "mf.aria": "Visueller Gleichungseditor", "mf.hint.fraction": "Bruch", "mf.hint.power": "Potenz", "mf.hint.index": "Index", "mf.hint.newline": "neue Zeile",
  "mf.keyboard": "Mathe-Tastatur", "mf.keyboardHide": "Tastatur ausblenden", "mf.keyboardTitle": "Bildschirm-Mathetastatur ein- oder ausblenden", "mf.tools": "Bearbeitungswerkzeuge",
  "drawer.insert": "Einfügen", "drawer.fraction": "Bruch", "drawer.root": "Wurzel", "drawer.matrix": "Matrix", "drawer.cases": "Fälle", "drawer.aligned": "Ausgerichtet",
  "drawer.rows": "Zeilen & Spalten", "drawer.rowAbove": "Zeile oberhalb", "drawer.rowBelow": "Zeile unterhalb", "drawer.colLeft": "Spalte links", "drawer.colRight": "Spalte rechts",
  "drawer.delRow": "Zeile löschen", "drawer.delCol": "Spalte löschen", "drawer.rowsHint": "Cursor in eine Matrix oder einen mehrzeiligen Block setzen",
  "drawer.mode": "Modus", "drawer.modeMath": "Mathe", "drawer.modeText": "Text", "drawer.modeLatex": "LaTeX",
  "drawer.color": "Farbe", "drawer.colorDefault": "Standardfarbe",
  "drawer.edit": "Bearbeiten", "drawer.undo": "Rückgängig", "drawer.redo": "Wiederholen", "drawer.selectAll": "Alles auswählen", "drawer.clear": "Leeren",
  "drawer.matrixSize": "Matrix", "drawer.matrixPick": "{r} × {c}-Matrix", "drawer.matrixHint": "Größe per Hover wählen", "drawer.borders": "Klammern", "drawer.font": "Schriftstil", "drawer.accent": "Akzente", "drawer.decoration": "Dekoration", "drawer.background": "Hintergrund", "drawer.bgNone": "Kein Hintergrund", "drawer.cut": "Ausschneiden", "drawer.copy": "Kopieren", "drawer.paste": "Einfügen", "align.title": "Ausrichtung", "align.left": "Linksbündig", "align.center": "Zentriert", "align.right": "Rechtsbündig", "align.relation": "Am =-Zeichen ausrichten", "align.spacing": "Zeilenabstand", "align.gapNormal": "Normaler Zeilenabstand", "align.gapRelaxed": "Lockerer Zeilenabstand", "align.gapLoose": "Weiter Zeilenabstand", "align.brace": "System", "align.braceTitle": "Zeilen mit einer {-Klammer gruppieren (Gleichungssystem)", "align.hintSingle": "Drücken Sie ↵ im Editor für eine neue Zeile; neue Zeilen nutzen diese Ausrichtung.", "align.hintMulti": "Gilt für alle Zeilen. ↵ fügt eine weitere Zeile hinzu.", "copy.more": "Weitere Formate",
  "pal.aria": "Symbolpalette", "pal.searchPh": "Suchen: pi, Integral, Matrix…", "pal.searchAria": "Symbole suchen", "pal.recent": "Zuletzt",
  "pal.count": "{n} Symbole · zum Einfügen klicken", "pal.none": "Keine Symbole gefunden.", "pal.insert": "{name} einfügen",
  "copy.latex": "LaTeX kopieren", "copy.as": "Kopieren als", "copy.copied": "{label} kopiert", "copy.failed": "Kopieren fehlgeschlagen",
  "copy.rawCode": "Rohcode", "copy.forText": "im Text", "copy.block": "Block", "copy.latexDisplay": "LaTeX-Display", "copy.word": "in Word einfügen", "copy.katex": "KaTeX-Markup",
  "copy.image": "Bild", "copy.scale": "Skalierung", "copy.background": "Hintergrund", "copy.bgNone": "Keiner", "copy.bgWhite": "Weiß", "copy.color": "Farbe",
  "copy.png": "PNG kopieren", "copy.copiedPng": "PNG kopiert", "copy.exported": "Exportiert", "copy.exportFailed": "Export fehlgeschlagen",
  "g.recent": "Zuletzt", "g.structures": "Strukturen", "g.operators": "Operatoren & Analysis", "g.greek": "Griechische Buchstaben", "g.relations": "Relationen & Logik", "g.arrows": "Pfeile",
  "g.accents": "Akzente & Schriften", "g.functions": "Funktionen", "g.builders": "Bausteine", "g.chemistry": "Chemie", "g.calculus": "Analysis", "g.bigops": "Große Operatoren",
  "g.delimiters": "Klammern", "g.sets": "Mengen & Zahlen", "g.comparison": "Vergleich", "g.misc": "Sonstige Symbole", "g.spacing": "Abstände", "g.fonts": "Schriften & Stil",
  "g.layouts": "Layouts", "g.linear": "Lineare Algebra", "g.probability": "Wahrscheinlichkeit", "g.physics": "Physik", "g.logic": "Logik & Beweise", "g.geometry": "Geometrie",
  "g.numbers": "Zahlentheorie", "g.cs": "Informatik", "g.units": "Einheiten & Text",
};

const ja: Dict = {
  "nav.editor": "エディター", "nav.library": "ライブラリ", "nav.symbols": "記号", "nav.examples": "例", "nav.open": "エディターを開く", "nav.theme": "ダークモード切り替え",
  "lang.label": "言語",
  "editor.loading": "エディターを読み込み中…", "editor.titlePh": "無題の数式", "editor.titleAria": "数式のタイトル", "editor.save": "保存", "editor.update": "更新",
  "editor.new": "新規", "editor.share": "共有リンク", "editor.example": "例を挿入", "editor.resetLayout": "レイアウトをリセット", "editor.resetLayoutTitle": "パネルサイズをリセット",
  "editor.saved": "ライブラリに保存しました", "editor.shareCopied": "共有リンクをコピーしました",
  "pane.code": "LaTeX コード", "pane.copyCode": "LaTeX コードをコピー", "pane.copied": "コピーしました", "pane.visual": "ビジュアルエディター", "pane.output": "表示結果",
  "pane.fixError": "エラーを修正するとプレビューが表示されます", "pane.startTyping": "入力を始めてください…",
  "macros.title": "カスタムマクロ", "macros.helpBefore": "1 行に 1 つ：", "macros.helpAfter": "プレビューとエクスポートに適用されます。",
  "mf.aria": "ビジュアル数式エディター", "mf.hint.fraction": "分数", "mf.hint.power": "上付き", "mf.hint.index": "下付き", "mf.hint.newline": "改行",
  "mf.keyboard": "数式キーボード", "mf.keyboardHide": "キーボードを隠す", "mf.keyboardTitle": "画面上の数式キーボードを表示・非表示", "mf.tools": "編集ツール",
  "drawer.insert": "挿入", "drawer.fraction": "分数", "drawer.root": "根号", "drawer.matrix": "行列", "drawer.cases": "場合分け", "drawer.aligned": "整列",
  "drawer.rows": "行と列", "drawer.rowAbove": "上に行を追加", "drawer.rowBelow": "下に行を追加", "drawer.colLeft": "左に列を追加", "drawer.colRight": "右に列を追加",
  "drawer.delRow": "行を削除", "drawer.delCol": "列を削除", "drawer.rowsHint": "行列または複数行ブロックの中にカーソルを置いてください",
  "drawer.mode": "モード", "drawer.modeMath": "数式", "drawer.modeText": "テキスト", "drawer.modeLatex": "LaTeX",
  "drawer.color": "色", "drawer.colorDefault": "既定の色",
  "drawer.edit": "編集", "drawer.undo": "元に戻す", "drawer.redo": "やり直す", "drawer.selectAll": "すべて選択", "drawer.clear": "クリア",
  "drawer.matrixSize": "行列", "drawer.matrixPick": "{r} × {c} 行列", "drawer.matrixHint": "ホバーでサイズを選択", "drawer.borders": "括弧", "drawer.font": "書体", "drawer.accent": "アクセント", "drawer.decoration": "装飾", "drawer.background": "背景色", "drawer.bgNone": "背景なし", "drawer.cut": "切り取り", "drawer.copy": "コピー", "drawer.paste": "貼り付け", "align.title": "配置", "align.left": "左揃え", "align.center": "中央揃え", "align.right": "右揃え", "align.relation": "= 記号で揃える", "align.spacing": "行間", "align.gapNormal": "標準の行間", "align.gapRelaxed": "ゆったりした行間", "align.gapLoose": "広い行間", "align.brace": "連立", "align.braceTitle": "各行を { 括弧でまとめる（連立方程式）", "align.hintSingle": "エディタで ↵ を押すと改行します。新しい行はこの配置になります。", "align.hintMulti": "すべての行に適用されます。↵ で行を追加します。", "copy.more": "その他の形式",
  "pal.aria": "記号パレット", "pal.searchPh": "検索：pi、積分、行列…", "pal.searchAria": "記号を検索", "pal.recent": "最近",
  "pal.count": "{n} 個の記号 · クリックで挿入", "pal.none": "記号が見つかりません。", "pal.insert": "{name} を挿入",
  "copy.latex": "LaTeX をコピー", "copy.as": "形式でコピー", "copy.copied": "{label} をコピーしました", "copy.failed": "コピーに失敗しました",
  "copy.rawCode": "そのまま", "copy.forText": "文中用", "copy.block": "ブロック", "copy.latexDisplay": "LaTeX ディスプレイ", "copy.word": "Word に貼り付け", "copy.katex": "KaTeX マークアップ",
  "copy.image": "画像", "copy.scale": "倍率", "copy.background": "背景", "copy.bgNone": "なし", "copy.bgWhite": "白", "copy.color": "色",
  "copy.png": "PNG をコピー", "copy.copiedPng": "PNG をコピーしました", "copy.exported": "エクスポートしました", "copy.exportFailed": "エクスポートに失敗しました",
  "g.recent": "最近", "g.structures": "構造", "g.operators": "演算子と微積分", "g.greek": "ギリシャ文字", "g.relations": "関係と論理", "g.arrows": "矢印",
  "g.accents": "アクセントと書体", "g.functions": "関数", "g.builders": "ビルダー", "g.chemistry": "化学", "g.calculus": "微積分", "g.bigops": "大型演算子",
  "g.delimiters": "括弧", "g.sets": "集合と数", "g.comparison": "比較", "g.misc": "その他の記号", "g.spacing": "スペース", "g.fonts": "書体とスタイル",
  "g.layouts": "レイアウト", "g.linear": "線形代数", "g.probability": "確率", "g.physics": "物理", "g.logic": "論理と証明", "g.geometry": "幾何",
  "g.numbers": "整数論", "g.cs": "計算機科学", "g.units": "単位とテキスト",
};

const DICTS: Record<Lang, Dict> = {
  en,
  zh: { ...zh, ...PAGES_ZH },
  fr: { ...fr, ...PAGES_FR },
  de: { ...de, ...PAGES_DE },
  ja: { ...ja, ...PAGES_JA },
};
const LANG_KEY = "lee:lang";

function detect(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY) as Lang | null;
    if (saved && saved in DICTS) return saved;
  } catch { /* storage unavailable */ }
  if (typeof navigator !== "undefined") {
    const nav = navigator.language.toLowerCase().slice(0, 2);
    if (nav in DICTS) return nav as Lang;
  }
  return "en";
}

export const $lang = atom<Lang>(typeof window === "undefined" ? "en" : detect());

export function setLang(l: Lang) {
  $lang.set(l);
  try { localStorage.setItem(LANG_KEY, l); } catch { /* ignore */ }
}

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = DICTS[lang]?.[key] ?? en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

/** Translate a symbol group title by id, falling back to the catalogue's English title. */
export function groupTitle(lang: Lang, id: string, fallback: string): string {
  const k = `g.${id}` as Key;
  return k in en ? translate(lang, k) : fallback;
}

if (typeof window !== "undefined") {
  $lang.subscribe((l) => {
    const meta = LANGS.find((x) => x.id === l)!;
    document.documentElement.lang = meta.html;
    // Static (Astro) chrome such as the nav opts in with data-i18n="key".
    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
      el.textContent = translate(l, el.dataset.i18n as Key);
    });
    document.querySelectorAll<HTMLElement>("[data-i18n-label]").forEach((el) => {
      el.setAttribute("aria-label", translate(l, el.dataset.i18nLabel as Key));
    });
    // Data-driven text (example titles, tags…) keyed by its English source.
    document.querySelectorAll<HTMLElement>("[data-i18n-c]").forEach((el) => {
      el.textContent = tc(l, el.dataset.i18nC!);
    });
    const titleKey = document.documentElement.dataset.titleKey;
    if (titleKey) document.title = translate(l, titleKey as Key);
  });
}
