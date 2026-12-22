/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/* prettier-ignore-start */
import React from "react";
import { classNames } from "@plasmicapp/react-web";

export type AboutIconSvgIconProps = React.ComponentProps<"svg"> & {
  title?: string;
};

export function AboutIconSvgIcon(props: AboutIconSvgIconProps) {
  const { className, style, title, ...restProps } = props;
  return (
    <svg
      xmlns={"http://www.w3.org/2000/svg"}
      fill={"none"}
      stroke={"currentColor"}
      strokeLinecap={"round"}
      strokeWidth={"1.4"}
      viewBox={"0 0 16 16"}
      height={"1em"}
      className={classNames("plasmic-default__svg", className)}
      style={style}
      {...restProps}
    >
      {title && <title>{title}</title>}

      <circle cx={"8"} cy={"8"} r={"6.5"}></circle>

      <path d={"M8 7.2v4"}></path>

      <circle
        cx={"8"}
        cy={"4.8"}
        r={".75"}
        fill={"currentColor"}
        stroke={"none"}
      ></circle>
    </svg>
  );
}

export default AboutIconSvgIcon;
/* prettier-ignore-end */
