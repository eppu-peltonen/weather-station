interface TabContentProps {
	id: string
	children: React.ReactNode
}

const TabContent = ({ id, children }: TabContentProps) => {
	return (
		<div className="content" id={id}>
			{children}
		</div>
	)
}

export default TabContent
