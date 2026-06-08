// ────────────────────────────────────────────────────────────
//  Lexicon — AI prompts (server-side, consumed by route handlers)
//  Centralized so route handlers stay thin and prompts are easy to tune.
// ────────────────────────────────────────────────────────────

export const EXTRACT_WORDS_FROM_IMAGE_PROMPT = `提取图片中的英文单词。直接返回JSON: {"words":[{"word":"...","pos":"...","definition":"中文释义"}]}
规则:去重、合并为原型、忽略人名地名、释义用中文。只返回JSON，不要其他内容。`;

export const EXTRACT_WORDS_FROM_TEXT_PROMPT = `从文本中提取英文单词。直接返回JSON: {"words":[{"word":"...","pos":"...","definition":"中文释义"}]}
规则:去重、合并为原型、忽略人名地名、释义用中文。只返回JSON，不要其他内容。`;

export const GENERATE_PASSAGE_PROMPT = `根据词汇生成英语阅读文章。直接返回JSON: {"title":"...","content":"...","translation":"..."}
要求:200-300词，80%用用户词汇，适配难度。只返回JSON。`;

export const GENERATE_QUESTIONS_PROMPT = `基于文章生成5道阅读题。直接返回JSON: {"questions":[{"type":"main-idea|detail|vocab","stem":"...","options":["A","B","C","D"],"answer":"...","explanation":"..."}]}
题型:主旨1道、细节3道、词汇1道。只返回JSON。`;
