import { Fragment } from 'react';

export const BreakableName = ({ name }: { name: string }) => {
  const parts = name.split('/');
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && <>/<wbr /></>}
        </Fragment>
      ))}
    </>
  );
};
