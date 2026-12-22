/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/* prettier-ignore-start */
import React from "react";
import { classNames } from "@plasmicapp/react-web";

export type Icon4IconProps = React.ComponentProps<"svg"> & {
  title?: string;
};

export function Icon4Icon(props: Icon4IconProps) {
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

      <circle cx={"7"} cy={"6"} r={"3"}></circle>

      <path d={"M2 18v-3q5-6 10 0v3m1-14a3 3 0 0 1 0 6m1 2q4 0 4 6"}></path>
    </svg>
  );
}

export default Icon4Icon;
/* prettier-ignore-end */
