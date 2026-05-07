import React from "react";

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = "",
  title,
  description,
  action,
}) => {
  return (
    <div
      className={[
        "bg-white rounded-xl shadow-sm border border-alika-gray-200",
        className,
      ].join(" ")}
    >
      {(title || description || action) && (
        <div className="px-6 py-4 border-b border-alika-gray-100 flex items-start justify-between gap-4">
          <div>
            {title && (
              <h3 className="text-lg font-semibold text-alika-gray-800">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-sm text-alika-gray-600 mt-0.5">
                {description}
              </p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
};
