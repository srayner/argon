import Link from "next/link";
import styles from "./button.module.css";

type ButtonProps = {
  size?: "small" | "medium" | "large";
  color?: "primary" | "secondary" | "danger";
  type?: "button" | "submit" | "reset";
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
};

const Button = ({
  size = "medium",
  color = "primary",
  type = "button",
  children,
  onClick = () => {},
  href,
  disabled = false,
}: ButtonProps) => {
  const getSizeClass = (size: ButtonProps["size"]) => {
    switch (size) {
      case "small":
        return styles.btnSmall;
      case "medium":
        return styles.btnMedium;
      case "large":
        return styles.btnLarge;
      default:
        return "";
    }
  };

  const getColorClass = (color: ButtonProps["color"]) => {
    switch (color) {
      case "primary":
        return styles.btnPrimary;
      case "secondary":
        return styles.btnSecondary;
      case "danger":
        return styles.btnDanger;
      default:
        return "";
    }
  };

  const buttonClasses = `${styles.btn} ${getSizeClass(size)} ${getColorClass(
    color
  )}`;

  return href ? (
    <Link href={href} className={buttonClasses}>
      {children}
    </Link>
  ) : (
    <button
      className={buttonClasses}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

export default Button;
