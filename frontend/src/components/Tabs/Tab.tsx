import { useTabs } from "./TabsContext"

interface TabProps {
	id: string
	children: React.ReactNode
}

const Tab = ({ id, children }: TabProps) => {
	const { activeTab, setActiveTab } = useTabs()
	return (
		<>
			<input
				id={id}
				type="radio"
				name="tabs"
				checked={activeTab === id}
				onChange={() => setActiveTab(id)}
			/>
			<label htmlFor={id}>{children}</label>
		</>
	)
}

export default Tab
