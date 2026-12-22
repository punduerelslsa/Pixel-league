/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/* prettier-ignore-start */
import React from "react";
import { classNames } from "@plasmicapp/react-web";

export type Icon7IconProps = React.ComponentProps<"svg"> & {
  title?: string;
};

export function Icon7Icon(props: Icon7IconProps) {
  const { className, style, title, ...restProps } = props;
  return (
    <svg
      xmlns={"http://www.w3.org/2000/svg"}
      className={classNames("plasmic-default__svg", className, "pl-nav-icon")}
      viewBox={"0 0 20 20"}
      height={"1em"}
      style={{
        fill: "currentcolor",

        ...(style || {})
      }}
      {...restProps}
    >
      {title && <title>{title}</title>}

      <path d={"M4 2h12v16H4Zm3 4h6m-6 4h6m-6 4h4"}></path>
    </svg>
  );
}

export default Icon7Icon;
/* prettier-ignore-end */
