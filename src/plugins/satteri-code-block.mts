import { defineMdastPlugin } from 'satteri';

export const satteriCodeBlock = () => {
  return defineMdastPlugin({
    name: 'satteri-code-block',
    code(node) {
      if (node.data?.__codeBlockWrapped) return;
      node.data = node.data ?? {};
      node.data.__codeBlockWrapped = true;

      const lang = node.lang ?? 'text';

      const headerNode = {
        type: 'codeBlockHeader',
        data: {
          hName: 'div',
          hProperties: { className: ['code-block-header'] },
        },
        children: [
          {
            type: 'codeBlockLang',
            data: {
              hName: 'span',
              hProperties: { className: ['code-block-lang'] },
            },
            children: [{ type: 'text', value: lang }],
          },
          {
            type: 'codeBlockActions',
            data: {
              hName: 'div',
              hProperties: { className: ['code-block-actions'] },
            },
            children: [
              {
                type: 'codeBlockBtn',
                data: {
                  hName: 'button',
                  hProperties: {
                    className: ['code-block-btn', 'code-block-wrap'],
                    type: 'button',
                  },
                },
                children: [{ type: 'text', value: '换行' }],
              },
              {
                type: 'codeBlockBtn',
                data: {
                  hName: 'button',
                  hProperties: {
                    className: ['code-block-btn', 'code-block-copy'],
                    type: 'button',
                    'aria-label': '复制代码',
                  },
                },
                children: [{ type: 'text', value: '复制' }],
              },
            ],
          },
        ],
      };

      return {
        type: 'codeBlockWrapper',
        data: {
          hName: 'div',
          hProperties: { className: ['code-block'] },
        },
        children: [headerNode, node],
      };
    },
  });
};