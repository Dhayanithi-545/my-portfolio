import React from 'react';

// Zero-dependency, XSS-safe remark plugin turning ==text== into <mark>
export function remarkHighlight() {
  const splitHighlights = (nodes) => {
    const out = [];
    for (const node of nodes) {
      if (node.type === 'text' && typeof node.value === 'string' && node.value.includes('==')) {
        const parts = node.value.split(/(==[^=\n]+==)/g);
        for (const part of parts) {
          if (!part) continue;
          if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
            out.push({
              type: 'highlight',
              data: { hName: 'mark' },
              children: [{ type: 'text', value: part.slice(2, -2) }],
            });
          } else {
            out.push({ type: 'text', value: part });
          }
        }
      } else if (Array.isArray(node.children)) {
        out.push({ ...node, children: splitHighlights(node.children) });
      } else {
        out.push(node);
      }
    }
    return out;
  };

  return (tree) => {
    if (Array.isArray(tree.children)) {
      tree.children = splitHighlights(tree.children);
    }
  };
}

export function getNodeText(children) {
  return React.Children.toArray(children)
    .map((child) => {
      if (typeof child === 'string' || typeof child === 'number') return String(child);
      if (React.isValidElement(child) && child.props?.children) {
        return getNodeText(child.props.children);
      }
      return '';
    })
    .join('');
}
