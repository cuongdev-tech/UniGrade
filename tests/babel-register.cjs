require('@babel/register')({
  extensions: ['.js', '.cjs'],
  ignore: [/node_modules/],
  presets: [[require.resolve('@babel/preset-env'), { targets: { node: 'current' } }]],
});
