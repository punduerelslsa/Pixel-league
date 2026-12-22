/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/* prettier-ignore-start */
import React from "react";
import { classNames } from "@plasmicapp/react-web";

export type Icon5IconProps = React.ComponentProps<"svg"> & {
  title?: string;
};

export function Icon5Icon(props: Icon5IconProps) {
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

      <path d={"m2 17 5-7 4 3 7-9m-6 0h6v6"}></path>
    </svg>
  );
}

export default Icon5Icon;
/* prettier-ignore-end */
