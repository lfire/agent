// 第 090 讲 · Excel / CSV 解析与数据质量检查
// 讲内代码片段：为配合正文逐行讲解做了精简，不能单独运行。
//   它依赖 llm / tools / config / trace 等模块；完整可运行工程见 examples/starter/
//   零密钥起步：node examples/starter/run.mjs --stub
// 由 tools/course/gen_course.py 从 content/ 生成；修改正文请改数据源。

import pandas as pd

df = pd.read_excel(path)
report = {
    'rows': len(df),
    'columns': {
        c: {
            'dtype': str(df[c].dtype),
            'missing': round(df[c].isna().mean(), 3),
            'unique': int(df[c].nunique())
        } for c in df.columns
    },
    'duplicate_rows': int(df.duplicated().sum()),
    'date_range': [
        str(df['date'].min()),
        str(df['date'].max())
    ] if 'date' in df else None,
}
# 报告给模型；实际计算仍在 pandas / SQL 里完成
